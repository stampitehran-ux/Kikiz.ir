# Content Model

Collections: site_settings, pages, services, projects, project_media, articles, faqs, locations, leads, seo_meta, redirects, media_assets.

هر متن، عکس، CTA، پروژه و مقاله باید در CMS قابل ویرایش باشد.

## Projects
- Every project has a stable unique slug and one reusable public case-study template.
- Project records default to draft/unpublished; archive visibility and ordering are dashboard-controlled.
- Project details, media, services, outcomes, testimonials, related work, localized content, and SEO metadata are independent fields.
- Empty fields are not replaced with invented content or stock imagery. Empty drafts are not publicly indexed.
- Project media belongs to a project, supports ordering/captions/alt text, and requires safe upload validation.
- See `docs/19_PROJECT_CASE_STUDY_TEMPLATE.md` for the complete case-study field model and publishing rules.
