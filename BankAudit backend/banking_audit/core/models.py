from django.db import models

from django.db import models
from django.contrib.auth.models import AbstractUser


# ============================================================
# UTILISATEUR PERSONNALISÉ
# ============================================================
class User(AbstractUser):
    """
    Utilisateur étendu avec rôle admin ou client.
    """
    ROLE_CHOICES = [
        ('superadmin', 'Super Administrateur'),
        ('caissier', 'Caissier'),
        ('client', 'Client'),
    ]
    role = models.CharField(max_length=15, choices=ROLE_CHOICES, default='client')
    email = models.EmailField(unique=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'first_name', 'last_name']

    def __str__(self):
        return f"{self.get_full_name()} ({self.role})"


# ============================================================
# CLIENT (compte bancaire)
# ============================================================
class Client(models.Model):
    numCompte = models.CharField(max_length=20, unique=True, verbose_name="Numéro de compte")
    nomClient = models.CharField(max_length=100, verbose_name="Nom du client")
    solde = models.DecimalField(max_digits=15, decimal_places=2, default=0.00, verbose_name="Solde")
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='client_profile'
    )
    date_creation = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Client"
        verbose_name_plural = "Clients"

    def __str__(self):
        return f"{self.nomClient} — Compte: {self.numCompte} — Solde: {self.solde} Ar"


# ============================================================
# RETRAIT
# ============================================================
class Retrait(models.Model):
    numRetrait = models.AutoField(primary_key=True, verbose_name="N° Retrait")
    numCheque = models.CharField(max_length=30, verbose_name="N° Chèque")
    numCompte = models.ForeignKey(
        Client,
        to_field='numCompte',
        on_delete=models.CASCADE,
        db_column='numCompte',
        verbose_name="Compte client"
    )
    montant = models.DecimalField(max_digits=15, decimal_places=2, verbose_name="Montant")
    date_retrait = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "Retrait"
        verbose_name_plural = "Retraits"

    def __str__(self):
        return f"Retrait #{self.numRetrait} — Compte: {self.numCompte_id} — {self.montant} Ar"


# ============================================================
# AUDIT RETRAIT (table d'audit)
# ============================================================
class AuditRetrait(models.Model):
    ACTION_CHOICES = [
        ('INSERT', 'Ajout'),
        ('UPDATE', 'Modification'),
        ('DELETE', 'Suppression'),
    ]
    typeAction = models.CharField(max_length=10, choices=ACTION_CHOICES, verbose_name="Type d'action")
    dateMiseAJour = models.DateTimeField(auto_now_add=True, verbose_name="Date de mise à jour")
    numRetrait = models.IntegerField(verbose_name="N° Retrait")
    numCompte = models.CharField(max_length=20, verbose_name="N° Compte")
    nomClient = models.CharField(max_length=100, verbose_name="Nom Client")
    montantAncien = models.DecimalField(
        max_digits=15, decimal_places=2, null=True, blank=True,
        verbose_name="Montant ancien"
    )
    montantNouv = models.DecimalField(
        max_digits=15, decimal_places=2, null=True, blank=True,
        verbose_name="Montant nouveau"
    )
    utilisateur = models.CharField(max_length=150, verbose_name="Utilisateur")

    class Meta:
        verbose_name = "Audit Retrait"
        verbose_name_plural = "Audits Retrait"
        ordering = ['-dateMiseAJour']

    def __str__(self):
        return f"[{self.typeAction}] Retrait #{self.numRetrait} par {self.utilisateur}"

# Create your models here.
