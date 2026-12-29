# Clinical XAI Visual Atlas

**Live interactive site:** https://zengsihang.github.io/clinical-xai-atlas/

An interactive, zero-dependency web application designed to help clinicians, trainees, clinician-researchers, and peer reviewers learn and compare the **43 most common clinical machine learning visualization types** across **5 functional categories** (`N = 13,383` occurrences from `1,813` open-access clinical ML articles, 2020–2026).

Companion software to: *Interpreting Clinical Machine Learning Visualizations for Clinicians: A Plain-Language Guide to Explainability Methods and Examples* (Sihang Zeng, Zhaoyi Sun, Ruth Etzioni, Meliha Yetisgen, Matthew Thompson).

## Key Workflows

1. **Explore Single Visual:** Search and filter all 43 visualization types by taxonomy category, inspect high-resolution examples with synchronized numbered reading pins, toggle between **Guide** and **Details** (plain-language & technical explanations plus concept-check questions), toggle the unannotated reference ultrasound on imaging overlays, and review key clinical questions and common pitfalls.
2. **Compare Within Category:** Compare 2 or 3 visualizations from the same category side by side on shared clinical benchmark cohorts via curated clinical comparison presets (*Spatial Imaging*, *Dimensional Reduction*, *SHAP Sequence*, *Clinical Evaluation*) or custom category/panel selectors, paired with a synchronized comparison table and shared clinical takeaway.
3. **Overview:** Explore the 5-category empirical landscape and the three public educational benchmark cohorts (Breast Cancer Wisconsin FNA Cytology, BreastMNIST Breast Ultrasound, and Stanford Heart Transplant Survival).

## Direct Deep Links
- Single visual guided reading (SHAP Beeswarm): `https://zengsihang.github.io/clinical-xai-atlas/?view=explore&item=shap-beeswarm&step=2&callouts=1&depth=guide`
- Spatial imaging comparison: `https://zengsihang.github.io/clinical-xai-atlas/?view=compare&preset=imaging-spatial`
- Dimensional reduction comparison: `https://zengsihang.github.io/clinical-xai-atlas/?view=compare&preset=dim-reduction`
- Taxonomy & datasets overview: `https://zengsihang.github.io/clinical-xai-atlas/?view=taxonomy`
