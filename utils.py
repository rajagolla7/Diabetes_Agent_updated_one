import streamlit as st

def inject_clinical_custom_css():
    """
    Injects custom CSS to style the Streamlit interface with a highly polished,
    modern dark slate theme with glowing emerald outlines.
    """
    st.markdown("""
    <style>
    /* Styling adjustments for clinical dark aesthetic in Streamlit */
    .stApp {
        background-color: #0b0f19;
        color: #f1f5f9;
    }
    h1, h2, h3, h4, h5, h6 {
        color: #34d399 !important;
        font-family: 'Inter', sans-serif;
    }
    div[data-testid="stMetricValue"] {
        font-size: 2.2rem !important;
        font-weight: 800 !important;
        color: #34d399 !important;
    }
    div[data-testid="stMetricDelta"] {
        color: #f87171 !important;
    }
    /* Expander card custom style */
    .streamlit-expanderHeader {
        background-color: #111827 !important;
        border: 1px solid rgba(255,255,255,0.05) !important;
        border-radius: 8px !important;
    }
    .stButton>button {
        background: linear-gradient(135deg, #059669 0%, #0d9488 100%) !important;
        color: #022c22 !important;
        font-weight: bold !important;
        border: none !important;
        border-radius: 10px !important;
        padding: 0.6rem 1.2rem !important;
        transition: all 0.3s ease !important;
    }
    .stButton>button:hover {
        background: linear-gradient(135deg, #10b981 0%, #14b8a6 100%) !important;
        box-shadow: 0 4px 15px rgba(16, 185, 129, 0.25) !important;
        transform: translateY(-1px) !important;
    }
    </style>
    """, unsafe_allow_html=True)

def format_indicator_status(status):
    """
    Returns visual badge formatting based on the clinical status of biomarkers.
    """
    if status == "Critical":
        return "🔴 Critical Level"
    elif status == "Elevated":
        return "🟡 Elevated / Pre-Diabetic"
    else:
        return "🟢 Safe / Normal Range"
