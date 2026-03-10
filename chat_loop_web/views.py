from django.shortcuts import render, redirect
from django.contrib.auth import login, authenticate, logout
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.conf import settings
from .forms import SignUpForm, UserDetails
from .models import User_details
import requests
import json

TAVILY_API_KEY = settings.TAVILY_API_KEY
MISTRAL_API_KEY = settings.MISTRAL_API_KEY


def _has_completed_profile(user):
    if not user.is_authenticated:
        return False
    return User_details.objects.filter(user_name=user).exists()


def entrypoint(request):        

    if not request.user.is_authenticated:
        return redirect("signup")
    if _has_completed_profile(request.user):
        return redirect("chat_home")
    return redirect("profile_setup")


def tavily_search(query):

    url = "https://api.tavily.com/search"

    payload = {
        "api_key": TAVILY_API_KEY,
        "query": query,
        "search_depth": "basic",
        "max_results": 3
    }

    response = requests.post(url, json=payload)
    data = response.json()

    if "results" not in data:
        return ""

    contexts = []

    for r in data["results"][:3]:
        contexts.append(r["content"])

    search_context = "\n\n".join(contexts)

    # debugging print
    print("search_context:", search_context)

    return search_context

def login_view(request):
    if request.user.is_authenticated:
        if _has_completed_profile(request.user):
            return redirect("chat_home")
        return redirect("profile_setup")

    error = None
    username = ""
    
    if request.method == "POST":
        username = request.POST.get("username")
        password = request.POST.get("password")
        
        user = authenticate(request, username=username, password=password)
        
        if user is not None:
            login(request, user)
            if _has_completed_profile(user):
                return redirect("chat_home")
            return redirect("profile_setup")
        else:
            error = "Invalid username or password"
    
    return render(request, "login.html", {
        "error": error,
        "page_props": {
            "error": error,
            "username": username,
        },
    })

def signup_view(request):
    if request.user.is_authenticated:
        if _has_completed_profile(request.user):
            return redirect("chat_home")
        return redirect("profile_setup")

    if request.method == 'POST':
        form = SignUpForm(request.POST)
        if form.is_valid():
            user = form.save(commit=False)
            user.set_password(form.cleaned_data['password'])
            user.save()
            login(request, user)  
            return redirect('profile_setup') 
    else:
        form = SignUpForm()

    return render(request, 'signup.html', {
        'form': form,
        'page_props': {
            'errors': [f"{key}: {', '.join(value)}" for key, value in form.errors.items()],
            'username': form.data.get('username', ''),
        },
    })


def profile_setup(request):
    if not request.user.is_authenticated:
        return redirect("login")

    if _has_completed_profile(request.user):
        return redirect("chat_home")
    
    if request.method == 'POST':
        form = UserDetails(request.POST)
        if form.is_valid():
            profile = form.save(commit=False)
            profile.user_name = request.user
            profile.save()
            return redirect('chat_home')
    else:
        form = UserDetails()
    return render(request, 'profile_setup.html', {
        'form': form,
        'page_props': {
            'errors': [f"{key}: {', '.join(value)}" for key, value in form.errors.items()],
            'competitive_exam': form.data.get('competitive_exam', ''),
            'exam_score': form.data.get('exam_score', ''),
            'exam_rank': form.data.get('exam_rank', ''),
            'address': form.data.get('address', ''),
        },
    })


def logout_view(request):
    logout(request)
    return redirect("login")

@login_required(login_url="login")
def chat_home(request):

    if not _has_completed_profile(request.user):
        return redirect("profile_setup")

    if "chat_history" not in request.session:
        request.session["chat_history"] = []

    if request.method == "POST":

        user_msg = request.POST.get("message")

        if not user_msg:
            return JsonResponse({"reply": "Please enter a message."})

        history = request.session["chat_history"]

        search_context = tavily_search(user_msg)

        recent_history = history[-10:]

        system_prompt = f"""
You are an AI career counseling assistant for engineering students.

Search Context:
{search_context if search_context else "No external information retrieved."}

Answer clearly and concisely.
"""

        messages = [
            {"role": "system", "content": system_prompt}
        ]

        for msg in recent_history:
            messages.append(msg)

        messages.append({
            "role": "user",
            "content": user_msg
        })

        payload = {
            "model": "mistral-small-latest",
            "messages": messages,
            "temperature": 0.7,
            "max_tokens": 500
        }

        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {MISTRAL_API_KEY}"
        }

        response = requests.post(
            "https://api.mistral.ai/v1/chat/completions",
            json=payload,
            headers=headers
        )

        data = response.json()

        print("Mistral_response", data)

        if "choices" in data:
            bot_reply = data["choices"][0]["message"]["content"]
        else:
            bot_reply = "Model error: " + str(data)

        history.append({
            "role": "user",
            "content": user_msg
        })

        history.append({
            "role": "assistant",
            "content": bot_reply
        })

        request.session["chat_history"] = history[-10:]
        request.session.modified = True

        return JsonResponse({"reply": bot_reply})

    return render(request, "chat.html", {
        "chat_history": request.session.get("chat_history", [])
    })