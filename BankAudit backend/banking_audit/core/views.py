from django.shortcuts import render
from django.db import transaction
from django.db.models import Q
from rest_framework import generics, status, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model, authenticate
from .models import Client, Retrait, AuditRetrait
from .serializers import (
    RegisterSerializer, UserSerializer,
    ClientSerializer, RetraitSerializer,
    AuditRetraitSerializer, AuditSummarySerializer
)

User = get_user_model()


# Ajouter en haut du fichier après les imports
def generate_num_compte():
    """Génère le prochain numéro de compte : CPT-001, CPT-002..."""
    last = Client.objects.order_by('-id').first()
    if not last:
        return 'CPT-001'
    # Extraire le numéro du dernier compte
    try:
        last_num = int(last.numCompte.split('-')[1])
        return f'CPT-{str(last_num + 1).zfill(3)}'
    except:
        return f'CPT-{str(Client.objects.count() + 1).zfill(3)}'


def generate_num_cheque():
    """Génère le prochain numéro de chèque : CHQ-2026-001, CHQ-2026-002..."""
    from datetime import datetime
    year = datetime.now().year
    last = Retrait.objects.filter(numCheque__startswith=f'CHQ-{year}-').order_by('-numRetrait').first()
    if not last:
        return f'CHQ-{year}-001'
    try:
        last_num = int(last.numCheque.split('-')[2])
        return f'CHQ-{year}-{str(last_num + 1).zfill(3)}'
    except:
        return f'CHQ-{year}-{str(Retrait.objects.filter(numCheque__startswith=f"CHQ-{year}-").count() + 1).zfill(3)}'





# ============================================================
# PERMISSIONS PERSONNALISÉES
# ============================================================
class IsAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['superadmin', 'caissier']



class IsAdminOrOwner(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.user.role == 'admin':
            return True
        if hasattr(obj, 'user'):
            return obj.user == request.user
        if hasattr(obj, 'numCompte') and hasattr(request.user, 'client_profile'):
            return obj.numCompte == request.user.client_profile
        return False

class IsSuperAdmin(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == 'superadmin'


class IsSuperAdminOrCaissier(permissions.BasePermission):
    """Superadmin ET caissier ont accès"""
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role in ['superadmin', 'caissier']

class CaissierListView(generics.ListCreateAPIView):
    permission_classes = [IsSuperAdmin]
    serializer_class = UserSerializer
    def get_queryset(self):
        return User.objects.filter(role='caissier')

# ============================================================
# HELPER : Enregistrement de l'audit (trigger Python)
# ============================================================
def enregistrer_audit(type_action, retrait, utilisateur, montant_ancien=None, montant_nouv=None):
    """
    Simule le comportement d'un trigger SQL.
    Enregistre l'opération dans AuditRetrait et met à jour le solde client.
    """
    client = retrait.numCompte

    AuditRetrait.objects.create(
        typeAction=type_action,
        numRetrait=retrait.numRetrait,
        numCompte=client.numCompte,
        nomClient=client.nomClient,
        montantAncien=montant_ancien,
        montantNouv=montant_nouv,
        utilisateur=utilisateur,
    )

    # Mise à jour du solde selon le type d'opération
    if type_action == 'INSERT':
        # Nouveau retrait : on débite le montant
        client.solde -= montant_nouv
    elif type_action == 'UPDATE':
        # Modification : on recrédite l'ancien et on débite le nouveau
        # Nouveau solde = Ancien solde + Montant_anc - Montant_nouv
        client.solde = client.solde + montant_ancien - montant_nouv
    elif type_action == 'DELETE':
        # Annulation du retrait : on recrédite le montant
        client.solde += montant_ancien

    client.save()


# ============================================================
# AUTH VIEWS
# ============================================================
class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register/"""
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response({
            'message': 'Inscription réussie.',
            'user': UserSerializer(user).data,
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """POST /api/auth/login/"""
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = request.data.get('email')
        password = request.data.get('password')
        user = authenticate(request, username=email, password=password)
        if not user:
            return Response({'error': 'Email ou mot de passe incorrect.'}, status=400)
        refresh = RefreshToken.for_user(user)
        return Response({
            'message': 'Connexion réussie.',
            'user': UserSerializer(user).data,
            'access': str(refresh.access_token),
            'refresh': str(refresh),
        })


class LogoutView(APIView):
    """POST /api/auth/logout/"""
    def post(self, request):
        try:
            refresh_token = request.data.get('refresh')
            token = RefreshToken(refresh_token)
            token.blacklist()
            return Response({'message': 'Déconnexion réussie.'})
        except Exception:
            return Response({'error': 'Token invalide.'}, status=400)


class MeView(generics.RetrieveUpdateAPIView):
    """GET/PUT /api/auth/me/"""
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


# ============================================================
# CLIENT VIEWS
# ============================================================
class ClientListCreateView(generics.ListCreateAPIView):
    """GET /api/clients/ — POST /api/clients/ (admin seulement)"""
    serializer_class = ClientSerializer

    def get_permissions(self):
        return [IsSuperAdminOrCaissier()]

    def get_queryset(self):
        user = self.request.user
        if user.role in ['superadmin', 'caissier']:
            return Client.objects.all().order_by('nomClient')
        # Le client ne voit que son propre compte
        if hasattr(user, 'client_profile'):
            return Client.objects.filter(user=user)
        return Client.objects.none()


class ClientDetailView(generics.RetrieveUpdateDestroyAPIView):
    """GET/PUT/DELETE /api/clients/<id>/"""
    serializer_class = ClientSerializer

    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH', 'DELETE']:
            return [IsSuperAdmin()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        if user.role in ['superadmin', 'caissier']:
            return Client.objects.all()
        if hasattr(user, 'client_profile'):
            return Client.objects.filter(user=user)
        return Client.objects.none()


# ============================================================
# RETRAIT VIEWS (avec trigger Python)
# ============================================================
class RetraitListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/retraits/       — Liste des retraits
    POST /api/retraits/       — Créer un retrait (déclenche le trigger INSERT)
    """
    serializer_class = RetraitSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role in ['superadmin', 'caissier']:
            return Retrait.objects.all().select_related('numCompte').order_by('-date_retrait')
        if hasattr(user, 'client_profile'):
            return Retrait.objects.filter(
                numCompte=user.client_profile
            ).select_related('numCompte').order_by('-date_retrait')
        return Retrait.objects.none()

    @transaction.atomic
    def perform_create(self, serializer):
        """Trigger INSERT — débite le compte et enregistre l'audit"""
        retrait = serializer.save()
        enregistrer_audit(
            type_action='INSERT',
            retrait=retrait,
            utilisateur=self.request.user.email,
            montant_ancien=None,
            montant_nouv=retrait.montant,
        )


class RetraitDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/retraits/<id>/  — Détail d'un retrait
    PUT    /api/retraits/<id>/  — Modifier (déclenche trigger UPDATE)
    DELETE /api/retraits/<id>/  — Supprimer (déclenche trigger DELETE)
    """
    serializer_class = RetraitSerializer
    permission_classes = [IsSuperAdminOrCaissier]


    def get_queryset(self):
        return Retrait.objects.all().select_related('numCompte')

    @transaction.atomic
    def perform_update(self, serializer):
        """Trigger UPDATE — recrédite l'ancien montant, débite le nouveau"""
        old_instance = self.get_object()
        montant_ancien = old_instance.montant
        retrait = serializer.save()
        enregistrer_audit(
            type_action='UPDATE',
            retrait=retrait,
            utilisateur=self.request.user.email,
            montant_ancien=montant_ancien,
            montant_nouv=retrait.montant,
        )

    @transaction.atomic
    def perform_destroy(self, instance):
        """Trigger DELETE — recrédite le montant et enregistre l'audit"""
        montant = instance.montant
        enregistrer_audit(
            type_action='DELETE',
            retrait=instance,
            utilisateur=self.request.user.email,
            montant_ancien=montant,
            montant_nouv=None,
        )
        instance.delete()


# ============================================================
# AUDIT VIEWS
# ============================================================
class AuditRetraitListView(generics.ListAPIView):
    """
    GET /api/audit/
    Retourne tous les audits avec le résumé des opérations.
    Accessible aux admins uniquement.
    """
    permission_classes = [IsSuperAdmin]
    serializer_class = AuditRetraitSerializer

    def get_queryset(self):
        qs = AuditRetrait.objects.all()
        # Filtres optionnels
        type_action = self.request.query_params.get('type_action')
        num_compte = self.request.query_params.get('numCompte')
        utilisateur = self.request.query_params.get('utilisateur')

        if type_action:
            qs = qs.filter(typeAction=type_action)
        if num_compte:
            qs = qs.filter(numCompte=num_compte)
        if utilisateur:
            qs = qs.filter(utilisateur__icontains=utilisateur)
        return qs

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()

        # Calcul du résumé
        total_insertions = queryset.filter(typeAction='INSERT').count()
        total_modifications = queryset.filter(typeAction='UPDATE').count()
        total_suppressions = queryset.filter(typeAction='DELETE').count()

        # Pagination standard
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response({
                'summary': {
                    'total_insertions': total_insertions,
                    'total_modifications': total_modifications,
                    'total_suppressions': total_suppressions,
                    'total_operations': total_insertions + total_modifications + total_suppressions,
                },
                'audits': serializer.data,
            })

        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'summary': {
                'total_insertions': total_insertions,
                'total_modifications': total_modifications,
                'total_suppressions': total_suppressions,
                'total_operations': total_insertions + total_modifications + total_suppressions,
            },
            'audits': serializer.data,
        })


class AuditClientView(generics.ListAPIView):
    """
    GET /api/audit/client/<numCompte>/
    Audit d'un compte spécifique (admin ou le client lui-même).
    """
    serializer_class = AuditRetraitSerializer

    def get_queryset(self):
        num_compte = self.kwargs['numCompte']
        return AuditRetrait.objects.filter(numCompte=num_compte)

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)
        return Response({
            'summary': {
                'total_insertions': queryset.filter(typeAction='INSERT').count(),
                'total_modifications': queryset.filter(typeAction='UPDATE').count(),
                'total_suppressions': queryset.filter(typeAction='DELETE').count(),
                'total_operations': queryset.count(),
            },
            'audits': serializer.data,
        })

    class CaissierListView(generics.ListAPIView):
        permission_classes = [IsSuperAdmin]
        serializer_class = UserSerializer

        def get_queryset(self):
            return User.objects.filter(role='caissier')
# Create your views here.


class NextNumCompteView(APIView):
    """GET /api/clients/next-num/ — retourne le prochain numéro de compte"""
    permission_classes = [IsSuperAdminOrCaissier]

    def get(self, request):
        return Response({'numCompte': generate_num_compte()})


class NextNumChequeView(APIView):
    """GET /api/retraits/next-cheque/ — retourne le prochain numéro de chèque"""
    permission_classes = [IsSuperAdminOrCaissier]

    def get(self, request):
        return Response({'numCheque': generate_num_cheque()})
