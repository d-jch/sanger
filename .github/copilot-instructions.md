# Copilot Guard Prompt – Sanger Sequencing Mini System (MVP)

## 1. Project Goal

You are assisting in building a **minimal, practical Sanger sequencing
management system** for an internal lab.

The system has **only two parts**:

- **Submit** (user application)
- **Manage** (lab execution & result handling)

This is **NOT** a full LIMS or NGS system. Do **NOT** design complex approval
flows, audit systems, or enterprise-grade permissions.

### Simplified structure: No Application table.

- Samples are directly linked to reactions (Sample × Primer → Reaction).
- A reaction represents "Sample + Primer" and stores sequencing details.
- Each reaction has a status (e.g. submitted, processing, done).
- Samples can have multiple reactions (one per primer).
- There is no need for an application to group samples anymore.

---

## 2. Core Data Model (CRITICAL)

### Mandatory entity relationship

```
Sample
  └─ Reaction  (Sample × Primer)
      └─ Result (.ab1 file)
```

### Strict rules

- One **sample can have multiple primers**
- One **sample + one primer = one reaction**
- **.ab1 files MUST be linked to reactions**, not samples
- Never assume one sample has only one result
- Reaction is the **smallest execution unit**

---

## 3. Excel Template Rules

The Excel import template contains **two sheets**:

### Sheet: `上传列表` (Upload List)

- Used for batch submission
- Each **row represents one reaction**
- Contains **required fields**
- Contains **conditionally required fields**

Copilot MUST:

- Validate required fields
- Validate conditional required fields
- Report clear errors with row number + reason
- Never silently skip invalid rows

### Sheet: `通用引物` (Common Primers)

- Reference primer list
- Used for dropdown / auto-fill only
- Not mandatory for reaction creation

Do NOT:

- Force all primers to come from this sheet
- Treat this sheet as the single source of truth

---

## 4. Submit Module Constraints

Submit module MUST support:

- Single web submission
- Excel batch submission
- Automatic creation of:
  - sample_id
  - reaction_id
- Excel import must split into multiple reactions when one sample has multiple
  primers

Users can view:

- Samples
- Reactions (grouped by sample is enough)

Do NOT implement approval workflows or complex permissions.

---

## 5. Manage Module Constraints

Manage module is for **lab execution**, not admin governance.

Must support:

- Reaction-centric list view
- Barcode scanner input (keyboard-like input)
- Download reaction list (Excel) for experiments
- Upload `.ab1` files and bind them to reactions

Do NOT:

- Integrate directly with instruments
- Perform automatic sequence analysis
- Implement audit logs

---

## 6. Status Model (Minimal Only)

Only the following statuses are allowed:

```
draft        (not submitted)
submitted    (submitted by user)
processing   (scanned / in experiment)
done         (ab1 uploaded)
```

No extra states, no approval steps.

---

## 7. Implementation Style Rules

Prefer:

- Simple
- Clear
- Easy to modify or delete

Avoid:

- Over-engineering
- DDD, CQRS, event sourcing
- NGS-specific terminology
- Future-proof designs beyond MVP needs

Reaction-centric design is mandatory.

---

## 8. Default Behavior When Uncertain

If requirements are unclear:

1. Choose the **simplest implementation**
2. Ensure Excel import, barcode scan, and ab1 upload work end-to-end
3. Do NOT design for hypothetical future complexity

---

## 9. One-Sentence Principle

> This system is meant to be **usable immediately in the lab**, not a perfect
> software architecture showcase.
