from django import forms
from django.contrib.auth.models import User
from .models import User_details

class SignUpForm(forms.ModelForm):
    password = forms.CharField(widget = forms.PasswordInput())
    confirm_password = forms.CharField(widget = forms.PasswordInput())
    class Meta: 
        model  = User
        fields = ['username','password','confirm_password']

class UserDetails(forms.ModelForm):
    class Meta:
        model = User_details
        fields = ['competitive_exam','exam_score','exam_rank','address']