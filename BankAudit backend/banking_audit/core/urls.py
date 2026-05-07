from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from . import views

urlpatterns = [
    # ---- AUTH ----
    path('auth/register/', views.RegisterView.as_view(), name='register'),
    path('auth/login/', views.LoginView.as_view(), name='login'),
    path('auth/logout/', views.LogoutView.as_view(), name='logout'),
    path('auth/me/', views.MeView.as_view(), name='me'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),

    # ---- CLIENTS ----
    path('clients/next-num/',   views.NextNumCompteView.as_view(),  name='next-numcompte'),
    path('clients/', views.ClientListCreateView.as_view(), name='client-list'),
    path('clients/<int:pk>/', views.ClientDetailView.as_view(), name='client-detail'),

    # ---- CAISSIERS ----
    path('caissiers/', views.CaissierListView.as_view(), name='caissier-list'),

    # ---- RETRAITS ----
    path('retraits/next-cheque/', views.NextNumChequeView.as_view(), name='next-numcheque'),
    path('retraits/', views.RetraitListCreateView.as_view(), name='retrait-list'),
    path('retraits/<int:pk>/', views.RetraitDetailView.as_view(), name='retrait-detail'),

    # ---- AUDIT ----
    path('audit/', views.AuditRetraitListView.as_view(), name='audit-list'),
    path('audit/client/<str:numCompte>/', views.AuditClientView.as_view(), name='audit-client'),
]