from django.urls import path
from . import views

urlpatterns = [
    path('', views.entrypoint, name='root'),
    path('signup/', views.signup_view, name='signup'),
    path("login/", views.login_view, name="login"),
    path("logout/", views.logout_view, name="logout"),
    path('profile-setup/', views.profile_setup, name='profile_setup'),
    path('chat/', views.chat_home, name='chat_home'),
]

