We are building a **Sanger Sequencing Management System** with the following key
features:

1. **Submit Module** (User side):
   - Users can submit sequencing requests either via a **web form** or **Excel
     file**.
   - **Excel file** contains two sheets: `上传列表` (Upload List) and `通用引物`
     (Universal Primers).
   - Each row in the "上传列表" corresponds to a **reaction** (Sample × Primer
     combination).

2. **Manage Module** (Lab technician side):
   - Technicians can view reactions, manage samples, and upload sequencing
     results (`.ab1` files).
   - The system will allow technicians to scan **barcodes** or manually input
     sample IDs to update reactions.
   - The system will allow downloading the **reaction list** in Excel format for
     lab use.

**Key Data Model:**

- The **Application** table has been removed.
- **Sample** is directly linked to **Reactions**.
- **Reaction** represents **Sample + Primer** combination, and each reaction has
  a status (e.g. submitted, processing, done).
- **Results** are stored with `.ab1` files linked to reactions.
- Each **Sample** can have multiple **Reactions**, and each **Reaction**
  corresponds to a specific **Primer**.

Please follow these instructions strictly as outlined in the
`copilot-guard-prompt-sanger.md` file. Ensure the database schema aligns with
the simplified model, and generate the necessary Deno, Fresh, and PostgreSQL
code to support the features mentioned above.

Specifically, your tasks include:

1. **Database schema generation** based on the provided model.
2. **Excel import logic** that maps the upload list to reactions.
3. **Reaction management** functionality, including barcode scanning and
   reaction status updates.
4. **File handling** for `.ab1` files, linked to reactions.
5. **Basic front-end and API** to interact with reactions and display results.

If any conflicts arise with the provided instructions, **follow the
`copilot-guard-prompt-sanger.md` file** strictly.

Begin by creating the database schema, followed by the Excel import feature and
reaction status management.

## note

- “Upload Excel” button actually opens the file picker
- make the Excel upload flow redirect back to /submit with a success banner
  (instead of landing on a raw JSON page), while keeping the JSON response for
  API clients
- make the per-reaction “Upload” button open the file picker directly (like we
  did for Excel), by moving the upload control into a Fresh island and
  auto-submitting once a file is chosen
- DATABASE_URL='postgresql://postgres:Freedog8@127.0.0.1:5432/postgres'
- submit页面添加一个模板下载功能，用来下载excel模板。批量上传后，跳转到用户的样品列表页面，样品的状态是draft，用户可以点击查看、修改、删除sample。“Single
  web
  submission”的提交按钮改为“保存”按钮，保存后也跳转到用户的样品列表页面。在用户的样品列表页面可以批量提交未提交的样品，也可以逐个提交。
- Manage是给technician看的。"Reaction
  list"要有提交时间，完成时间，申请人姓名。“Export reaction
  list”是导出选中的反应，可以批量选中反应。要有一个"Sample
  list"，选中样品后可以打印sample条码,
  可以批量选中样品，批量打印条码。扫码枪扫码后首先查找有没有样品对应：如果有，对应sample
  status变成received；如果没有样品对应，则给出提示。
