import os
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

REPORTS_DIR = "reports"

def generate_pdf_report(patient_name, patient_data, prediction, explanation, diet_plan, exercise_plan):
    """
    Creates a highly professional, well-formatted PDF medical record containing
    patient details, ML outputs, AI explanatory reports, and diet/exercise plans.
    """
    if not os.path.exists(REPORTS_DIR):
        os.makedirs(REPORTS_DIR)

    pdf_filename = f"Clinical-Dossier-{patient_name.replace(' ', '_')}.pdf"
    pdf_path = os.path.join(REPORTS_DIR, pdf_filename)
    
    # Page setup
    doc = SimpleDocTemplate(pdf_path, pagesize=letter, rightMargin=50, leftMargin=50, topMargin=50, bottomMargin=50)
    story = []
    
    # Color palette
    primary_color = colors.HexColor("#064e3b")    # Deep emerald
    secondary_color = colors.HexColor("#0f766e")  # Teal
    accent_color = colors.HexColor("#dc2626") if prediction['has_risk'] else colors.HexColor("#059669")
    text_dark = colors.HexColor("#1e293b")
    border_color = colors.HexColor("#cbd5e1")
    
    # Typography Styles
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        textColor=primary_color,
        spaceAfter=6
    )
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        textColor=colors.HexColor("#64748b"),
        spaceAfter=15,
        textTransform='uppercase'
    )
    heading_style = ParagraphStyle(
        'SecHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=secondary_color,
        spaceBefore=15,
        spaceAfter=8,
        borderPadding=4
    )
    body_style = ParagraphStyle(
        'DocBody',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=text_dark,
        leading=14,
        spaceAfter=10
    )
    
    # 1. Header Section
    story.append(Paragraph("Clinical Diagnostic Record", title_style))
    story.append(Paragraph("DIABETES PREVENTATIVE INTELLIGENCE REPORT", subtitle_style))
    story.append(Spacer(1, 10))
    
    # 2. Patient Dossier & Biomarkers Table
    dossier_data = [
        [Paragraph("<b>Patient Name:</b>", body_style), Paragraph(patient_name, body_style), Paragraph("<b>Fasting Glucose:</b>", body_style), Paragraph(f"{patient_data['glucose']} mg/dL", body_style)],
        [Paragraph("<b>Age:</b>", body_style), Paragraph(f"{patient_data['age']} years old", body_style), Paragraph("<b>Body Mass Index:</b>", body_style), Paragraph(f"{patient_data['bmi']} kg/m²", body_style)],
        [Paragraph("<b>Pregnancies:</b>", body_style), Paragraph(str(patient_data['pregnancies']), body_style), Paragraph("<b>Blood Pressure:</b>", body_style), Paragraph(f"{patient_data['bloodPressure']} mmHg", body_style)],
        [Paragraph("<b>Insulin Level:</b>", body_style), Paragraph(f"{patient_data['insulin']} uU/mL", body_style), Paragraph("<b>Genetic Pedigree (DPF):</b>", body_style), Paragraph(str(patient_data['dpf']), body_style)]
    ]
    
    t_dossier = Table(dossier_data, colWidths=[100, 150, 120, 140])
    t_dossier.setStyle(TableStyle([
        ('GRID', (0,0), (-1,-1), 0.5, border_color),
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#f8fafc")),
        ('PADDING', (0,0), (-1,-1), 6),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(t_dossier)
    story.append(Spacer(1, 15))
    
    # 3. Model Prediction Banner
    risk_text = "⚠️ HIGH DIABETES RISK DETECTED" if prediction['has_risk'] else "✅ LOW DIABETES RISK PROFILE"
    banner_data = [
        [Paragraph(f"<b>Diagnostic Predictor Output:</b> {risk_text}", ParagraphStyle('Banner', parent=body_style, fontName='Helvetica-Bold', fontSize=12, textColor=colors.white)),
         Paragraph(f"<b>Risk Probability:</b> {prediction['probability']}", ParagraphStyle('BannerProb', parent=body_style, fontName='Helvetica-Bold', fontSize=12, textColor=colors.white, alignment=2))]
    ]
    t_banner = Table(banner_data, colWidths=[350, 160])
    t_banner.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), accent_color),
        ('PADDING', (0,0), (-1,-1), 10),
        ('ALIGN', (1,0), (1,0), 'RIGHT'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(t_banner)
    story.append(Spacer(1, 15))
    
    # Helper to clean/format raw markdown strings for ReportLab paragraph blocks
    def clean_markdown_for_pdf(text):
        cleaned = text.replace('\n', '<br/>')
        cleaned = cleaned.replace('### ', '<b>').replace('#### ', '<b>')
        cleaned = cleaned.replace('**', '<b>').replace('*', '&bull; ')
        return cleaned

    # 4. AI Clinical Explanation
    story.append(Paragraph("I. AI Clinical Explanation Summary", heading_style))
    story.append(Paragraph(clean_markdown_for_pdf(explanation), body_style))
    story.append(Spacer(1, 10))
    
    # 5. Diet Plan
    story.append(Paragraph("II. Nutritional Glycemic Protocol", heading_style))
    story.append(Paragraph(clean_markdown_for_pdf(diet_plan), body_style))
    story.append(Spacer(1, 10))
    
    # 6. Exercise Plan
    story.append(Paragraph("III. Metabolic Conditioning Regimen", heading_style))
    story.append(Paragraph(clean_markdown_for_pdf(exercise_plan), body_style))
    story.append(Spacer(1, 15))
    
    # 7. Doctor Recommendation & Disclaimer Footer
    story.append(Paragraph("Clinical Notice & Professional Guidance", ParagraphStyle('DisHeading', parent=styles['Heading3'], fontSize=11, textColor=colors.HexColor("#475569"))))
    story.append(Paragraph("This document contains algorithmic medical indicators generated via advanced predictive modeling. It does NOT constitute a formal clinical diagnosis. The patient is strongly advised to share this complete PDF dossier with a primary care physician, general practitioner, or endocrinologist for standard clinical correlation and confirmatory laboratory panels (including oral glucose tolerance tests and HbA1c screening).", ParagraphStyle('DisclaimerText', parent=body_style, fontName='Helvetica-Oblique', fontSize=8, leading=11, textColor=colors.HexColor("#64748b"))))
    
    # Build PDF
    doc.build(story)
    return pdf_path
