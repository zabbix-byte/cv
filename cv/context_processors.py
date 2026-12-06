from cv import content

NAV = [
    ("experience", "Experience"),
    ("projects", "Projects"),
    ("research", "Research"),
    ("skills", "Skills"),
    ("press", "Press"),
    ("education", "Education"),
]


def site(request):
    """CV content for every template, as `cv` (see cv/content.py), plus the site navigation."""
    return {
        "cv": content,
        "nav": NAV,
        "stack_data": {"places": content.PLACES, "stack": content.STACK},
    }
