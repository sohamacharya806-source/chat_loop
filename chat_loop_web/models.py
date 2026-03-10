from django.db import models
from django.contrib.auth.models import User

class User_details(models.Model):
    user_name = models.OneToOneField(User, on_delete=models.CASCADE)
    competitive_exam = models.CharField(max_length = 100)
    exam_score = models.IntegerField()
    exam_rank = models.IntegerField()
    address = models.TextField()
    def __str__(self):
        return self.user_name.username

        