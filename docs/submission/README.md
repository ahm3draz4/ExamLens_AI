# Submission materials

The rendered paper, presentation and demo are under rendered/. Keep the private form worksheet outside the repository. Review the [disclosure](../ai_declaration.md) before submitting.

Build main.tex twice with pdfLaTeX and IEEEtran 1.8b in conference mode. Place evaluation/screenshots/production/home.png and evaluation/screenshots/local/{analysis,written}.png beside the source. The separate ExamLens_Report_Source directory in the handoff contains these inputs.

For the slides and voice track run from the project root with Python, ReportLab, PyMuPDF, Pillow, DejaVu fonts and FFmpeg with Flite and drawtext. Use a new directory for the intermediate files.

    mkdir -p ../artifacts/submission ../scratch/chapters
    python docs/submission/presentation.py ../scratch/chapters
    python docs/submission/produce.py ../scratch/chapters

To rebuild the MP4, first record ten browser chapters as 01.webm through 10.webm in that directory, following rendered/Narration.md. Use synthetic data and keep credentials out of view. The first two chapters show public Vercel pages. The remaining browser chapters use a local development account. The generated closing images are numbered 11–13. Run the last command with --render to align each recording to its narration and assemble the video. Revise both the script and onscreen labels for a new live recording after Atlas recovery.
