from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Client, Retrait, AuditRetrait

User = get_user_model()


# ============================================================
# AUTH SERIALIZERS
# ============================================================
class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    password2 = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ['email', 'username', 'first_name', 'last_name', 'password', 'password2', 'role']

    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({"password": "Les mots de passe ne correspondent pas."})
        return attrs

    def create(self, validated_data):
        validated_data.pop('password2')
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'email', 'username', 'first_name', 'last_name', 'role', 'date_joined']
        read_only_fields = ['id', 'date_joined']


# ============================================================
# CLIENT SERIALIZER
# ============================================================
class ClientSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = Client
        fields = ['id', 'numCompte', 'nomClient', 'solde', 'user', 'user_email', 'date_creation']
        read_only_fields = ['id', 'date_creation', 'user_email']


# ============================================================
# RETRAIT SERIALIZER
# ============================================================
class RetraitSerializer(serializers.ModelSerializer):
    nomClient = serializers.CharField(source='numCompte.nomClient', read_only=True)
    solde_actuel = serializers.DecimalField(
        source='numCompte.solde', max_digits=15, decimal_places=2, read_only=True
    )

    class Meta:
        model = Retrait
        fields = [
            'numRetrait', 'numCheque', 'numCompte', 'montant',
            'nomClient', 'solde_actuel', 'date_retrait'
        ]
        read_only_fields = ['numRetrait', 'date_retrait', 'nomClient', 'solde_actuel']

    def validate_montant(self, value):
        if value <= 0:
            raise serializers.ValidationError("Le montant doit être positif.")
        return value

    def validate(self, attrs):
        client = attrs.get('numCompte')
        montant = attrs.get('montant', 0)
        # Vérification solde suffisant pour INSERT
        if not self.instance and client.solde < montant:
            raise serializers.ValidationError({
                "montant": f"Solde insuffisant. Solde disponible: {client.solde} Ar"
            })
        return attrs


# ============================================================
# AUDIT RETRAIT SERIALIZER
# ============================================================
class AuditRetraitSerializer(serializers.ModelSerializer):
    typeAction_label = serializers.CharField(source='get_typeAction_display', read_only=True)

    class Meta:
        model = AuditRetrait
        fields = [
            'id', 'typeAction', 'typeAction_label', 'dateMiseAJour',
            'numRetrait', 'numCompte', 'nomClient',
            'montantAncien', 'montantNouv', 'utilisateur'
        ]


class AuditSummarySerializer(serializers.Serializer):
    """Résumé du nombre d'opérations par type"""
    total_insertions = serializers.IntegerField()
    total_modifications = serializers.IntegerField()
    total_suppressions = serializers.IntegerField()
    total_operations = serializers.IntegerField()
    audits = AuditRetraitSerializer(many=True)