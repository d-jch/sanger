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

### Updates to the Submit Page (User-side)

1. **Add Excel Template Download Functionality**
   - Add a "Download Template" button on the Submit page to download an Excel
     template. The template should include sample_name, primer_name,
     primer_sequence, and sample status (default to 'draft').

2. **Redirect after Batch Upload**
   - After batch uploading an Excel file, the user should be redirected to their
     **sample list page**, where the status of all uploaded samples is set to
     'draft'.

3. **Change Single Web Submission Button to Save**
   - Change the "Submit" button to a "Save" button on the Single Web Submission
     page.
   - After saving, set the sample status to 'draft' and redirect the user to
     their sample list page.

4. **Sample List Features**
   - On the sample list page:
     - Allow users to **view, edit, and delete** samples with 'draft' status.
     - Enable **batch submit** for multiple unsent samples.
     - Allow users to submit samples **one by one** (submit individually).

### Updates to the Manage Page (Technician-side)

1. **Reaction List Updates**
   - Add the following fields to the "Reaction List":
     - **Submission time**: When the sample was submitted.
     - **Completion time**: When the reaction was completed.
     - **Applicant's name**: The name of the user who submitted the sample.

2. **Export Reaction List**
   - Allow technicians to **select multiple reactions** and export them as a
     CSV/Excel file.

3. **Sample List Features**
   - Technicians should be able to:
     - **Select samples** and print barcode labels.
     - **Batch select multiple samples** and print barcode labels.

4. **Barcode Scanner Integration**
   - When a barcode is scanned:
     - **Check if the sample exists** in the database:
       - If found, update the sample status to 'received'.
       - If not found, show an error message: "No matching sample found. Please
         check."

### Updates for Received Status and User Filtering

1. **Received Status Handling**:
   - We will **not introduce a new status** named 'received'.
   - Instead, the `received` status will be represented by:
     - **`sample.received_at`**: The timestamp when the sample is marked as
       received.
     - **`reaction.status`**: Set to `processing` when the reaction is in
       progress.
   - A sample with `received_at` timestamp is considered received, and its
     reaction is marked as "processing".

2. **User-Specific Sample/Reaction List**:
   - Should be **per-user**, not global.
   - Each sample will be associated with a user through a **`user_id`** field
     (you can choose to use `user_id`, `username`, or a simple name field for
     this purpose).
   - After user login, **filter the samples by the `user_id`** to show only the
     current user's samples.

3. **technician-Specific Sample/Reaction List**:
   - The ist should be global.
   - The sample list show only the submitted samples.

4. **Excel Template**:
   - Refer to README, "通用引物"示例和"上传列表"示例

Ensure that:

- Users can view and modify only their own samples.
- Samples not yet submitted will show up with status 'draft' and allow editing.

### Updates to the Submit Page (User-side)

1. **Login Page: User ID as Chinese Name**
   - User ID should be allowed as a **Chinese name** (no specific restrictions).

2. **Remove 'Recent Samples' Section**
   - The "Recent samples" section is not required anymore and should be removed
     from the Submit page.

3. **Reaction Table Should Not Have Status**
   - Remove the `status` field from the **reaction** table.
   - The reaction status will no longer be tracked explicitly. Reaction progress
     will be inferred by timestamps like `received_at` and `completed_at`.

4. **User Reaction List and Result Download**
   - Users should be able to see **their own reaction list** and **download the
     sequencing results**.
   - Reactions are associated with users via a `user_id` field.

5. **No 'Go to Manage' Button**
   - The **Go to Manage** button should be removed from the User interface.

---

### Updates to the Manage Page (Technician-side)

1. **Separate 'Reaction List' and 'Sample List' in Two Tabs**
   - The "Reaction List" and "Sample List" should be presented in two separate
     tabs.

2. **Sample List Should Include Applicant's Name**
   - The **Sample List** should now also include the applicant's name (user's
     name). Ensure that each sample is linked to the appropriate user via the
     `user_id`.

3. **Simplified Date Format**
   - Date fields should use a simplified format like `YYYY-MM-DD HH:MM:SS`,
     instead of the long format
     `Fri Dec 26 2025 19:29:34 GMT+0800 (China Standard Time)`.

4. **Download Template Using Existing Excel Template**
   - The "Download Template" button should use the existing Excel template
     (`sanger_example.xlsx`), ensuring all sample types, primer types, and other
     options are aligned with the template.

5. **Required Field Validation Error Display**
   - When a required field is missing, validation should display a user-friendly
     message such as: "抗性：菌样必填" instead of the JSON error format like
     `{"ok":false,"errors":["抗性：菌样必填"]}`.

We need to correct the current implementation.

Important constraints:

1. UI language is Chinese only.

2. Authentication:
   - User name and role come from an external auth system.

- Assume ctx.state.user.username and ctx.state.user.role are already available.
- No login or password logic in this app.

3. Routes must be separated by role:

- User routes: /submit, /submit/samples, /submit/samples/:id, /submit/reactions
- Technician routes: /manage/samples, /manage/reactions
- Do not mix user and technician UI in the same page.

4. User-side rules:
   - Remove “申请人（可选）” input.
   - Sample type and primer type must use select inputs.
   - If primer type = 通用, select from 通用引物 database and allow
     multi-select.
   - Sample list columns (in order): 时间 | 样品名 | 样品类型 | 浓度 | 体积 |
     反应数 | 操作
   - No username column, no sample_code column.
   - Support multi-select and shift-select.
   - Sample edit page allows editing concentration, volume, and primers.
   - Do not show reaction_code or timestamps to users.
   - Users can see their own reactions and download results.
   - No “Go to Manage” button for users.

5. Technician-side rules:
   - Manage page uses two tabs: Sample List and Reaction List.
   - Sample list must include applicant name.
   - Barcode scanning sets sample.received_at if found, otherwise shows a
     friendly error.
   - Reaction list supports multi-select export.

6. Validation:
   - Required field validation must show human-readable Chinese messages.
   - Do NOT return raw JSON error blobs.

7. Excel:
   - Download Template must use the existing sanger_example.xlsx file.
   - All options (sample type, primer type, etc.) must align with this template.

Please fix the current pages accordingly before adding new features.

### Updates to the Submit Page (User-side)

1. **Single Submission and Sample Edit:**
   - The primer section of the "Submit" page should show a list of primers:
     - Display columns: Primer Name, Type, Sequence .
   - Add an "Add Primer" button:
     - Clicking it should open a dialog to add a primer.
     - Primer type should be selectable via tabs (suggest using 3 tabs or other
       better suggestions):
       - Universal primers: Select from the universal primer list (multiple can
         be selected).
       - Custom primers: Primer name is required.
       - If the primer is a synthetic one, **sequence** is also required.

2. **/submit/samples Page:**
   - Implement support for **multi-select** (shift-select) for the sample list.

---

### Updates to the Manage Page (Technician-side)

1. **/manage/samples Page (Sample List):**
   - Display the following columns to the sample list:
     - Submission Time, Applicant Name, Sample Name, Sample Type, Concentration,
       Volume, Reaction Count, Completion Time.
   - Support **multi-select** (shift-select) in the sample list.

2. **/manage/reactions Page (Reaction List):**
   - Display the following columns:
     - Submission Time, Applicant Name, Sample Name, Primer, Completion Time,
       Result, Upload .ab1.
   - Completion Time is triggered by the upload of the `.ab1` file.
   - Do not show "Scan / Input ID" field.

3. **Frontend Display of Time Fields:**
   - All time fields should be displayed with:
     - **Date in normal font size**
     - **Time in smaller font size on the second line**

---

### Updates to Authentication and Middleware

1. **Authentication:**
   - Use **Fresh 2 middlewares** to integrate with the external authentication
     system.
   - During development, provide mock users or roles for testing (e.g.,
     `user: test_user`, `role: technician`).
   - All users' identities (name and role) should come from the external
     authentication system.

2. **User ID (Login Page):**
   - Allow **User ID to be entered as Chinese name**.

你正在协助开发一个基于 Fresh 2 + Deno 的 Sanger 测序管理系统（MVP）。

=== 总体原则 ===

- 全部界面使用中文
- 避免引入不必要的概念，保持数据模型最小化
- 优先使用 Fresh 2 的中间件（middleware）处理横切逻辑
- 不要在页面或 API 中直接处理认证细节

=== 用户与认证（尚未完全实现）===

- 系统将接入 external authentication system
- 用户身份信息（username, display_name, role）必须来自认证系统
- 使用 Fresh 2 middleware 注入 ctx.state.user
- 支持角色：
  - user：普通提交用户
  - technician：测序技术员
- 开发阶段使用 mock middleware 提供测试用户，例如：
  - username: test_user
  - role: technician
- 业务代码不得区分 mock / real auth

=== 路由与角色分流 ===

- user 页面统一在 /submit/*
- technician 页面统一在 /manage/*
- middleware 根据 ctx.state.user.role 控制访问权限
- 不在同一页面通过 role 切换 UI

=== 数据模型（简化后）===

- 不存在 Application 概念
- Sample 是最小提交单元
- Reaction 从属于 Sample
- Sample 状态仅允许：
  - draft
  - submitted
  - processing
  - done
- “收到样品”通过 sample.received_at + reaction.processing 表示
- draft 状态下删除 sample 即物理删除，禁止软删除

=== 通用引物 ===

- 存在通用引物表
- 通用引物来源：
  - static/sanger_example.xlsx
  - sheet 名称为“通用引物”
- 提供 seed 脚本，将 Excel 中的引物导入数据库
- 支持多选通用引物

=== Submit / 编辑样品 页面（user）===

- 不显示“申请人”输入框（用户来自认证系统）
- 样品类型、引物类型使用 select
- 编辑引物区域：
  - 显示引物列表（名称、类型、序列）
  - 支持添加、删除、编辑
  - 添加引物使用弹窗
  - 引物类型使用 tab（通用 / 合成 / 其他）
  - 通用引物从数据库搜索选择，可多选
  - 引物名必填
  - 合成引物序列必填
- 样本支持多选：
  - 支持全选
  - 支持 shift-select

=== Samples 列表（user）===

- 不显示用户名
- 不显示 sample_code
- Reactions 列仅显示 reaction 数量
- 列顺序：
  - 时间
  - 样品名
  - 样品类型
  - 浓度
  - 体积
  - 反应数
  - 操作
- 时间显示为两行：
  - 第一行：日期（正常字体）
  - 第二行：时间（小字体）

=== 样品编辑页面（user）===

- 可编辑浓度、体积
- Reactions 区域：
  - 可增删改引物
  - 规则与 Submit 页面一致
  - 不显示 submitted / completed 时间
  - 不显示 reaction_code

=== Manage / Samples 页面（technician）===

- 列：
  - 提交时间
  - 申请人
  - 样品名
  - 样品类型
  - 浓度
  - 体积
  - 反应数
  - 完成时间
- 支持全选与 shift-select

=== Manage / Reactions 页面（technician）===

- 列：
  - 提交时间
  - 申请人
  - 样品名
  - 引物
  - 完成时间
  - 结果
  - 上传 .ab1
- 上传 .ab1 文件即视为完成，自动设置 completed_at
- 不需要“扫码 / 输入编号”功能

=== UI 行为规范 ===

- 所有列表支持 shift 多选
- 不要在前端假设用户身份
- 所有用户信息来自 ctx.state.user
