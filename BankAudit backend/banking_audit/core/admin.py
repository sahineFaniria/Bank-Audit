from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, Client, Retrait, AuditRetrait


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ['email', 'username', 'first_name', 'last_name', 'role']
    list_filter = ['role']
    fieldsets = BaseUserAdmin.fieldsets + (
        ('Rôle', {'fields': ('role',)}),
    )


@admin.register(Client)
class ClientAdmin(admin.ModelAdmin):
    list_display = ['numCompte', 'nomClient', 'solde', 'date_creation']
    search_fields = ['numCompte', 'nomClient']


@admin.register(Retrait)
class RetraitAdmin(admin.ModelAdmin):
    list_display = ['numRetrait', 'numCheque', 'numCompte', 'montant', 'date_retrait']
    list_filter = ['date_retrait']
    search_fields = ['numCheque', 'numCompte__numCompte']


@admin.register(AuditRetrait)
class AuditRetraitAdmin(admin.ModelAdmin):
    list_display = ['typeAction', 'numRetrait', 'numCompte', 'nomClient', 'montantAncien', 'montantNouv', 'utilisateur', 'dateMiseAJour']
    list_filter = ['typeAction', 'dateMiseAJour']
    search_fields = ['numCompte', 'nomClient', 'utilisateur']
    readonly_fields = ['typeAction', 'dateMiseAJour', 'numRetrait', 'numCompte', 'nomClient', 'montantAncien', 'montantNouv', 'utilisateur']

# Register your models here.
