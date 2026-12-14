# Scripts

Scripts that make data files for the site go here. An example is a script that writes a small JSON summary from `data/college_town_home_sales.csv`, so the site doesn't have to load the full 9 MB file.

If the site reads a file that a script made, commit both the script and the file it makes. Say in the main README how to run the script, so anyone can rerun it and get the same file.

Unless you switch to a framework that needs a build step (and update `.github/workflows/pages.yml` to match), the site must work as committed: GitHub Pages publishes the files as they are.

## verify_answers.py

An independent check of the site's answers to Q1–Q6, written with pandas. It makes no files; it prints every number the site shows so the two can be compared. Run it from the repository root:

```bash
python3 scripts/verify_answers.py
```
