## Copilot Usage

All code generation MUST follow the rules defined in:

- copilot-guard-prompt-sanger.md

If there is a conflict, the guard prompt always wins.

## Core Tables (Conceptual)

- sample
- reaction
- result

reaction is the smallest executable unit.

Tech preference:

- Deno + Fresh2 + Postgres
- Use jsr as possible
- The project has been initialized by running `deno run -Ar jsr:@fresh/init`.

## Core Data Model

We have simplified the schema to better align with the lab's workflow. The
primary entities are:

- **Sample**: Represents a biological sample submitted by the user.
- **Reaction**: Represents a sequencing reaction (Sample × Primer).
- **Result**: Stores the sequencing result (.ab1 file) linked to a Reaction.

The new structure does not use an "Application" table. Instead:

- Samples are directly associated with multiple reactions.
- Each reaction can have its own status (e.g. submitted, processing, completed).
- Each reaction is linked to one primer, and the sequencing result (.ab1 file)
  is directly linked to a reaction.

This structure is simpler and more aligned with the actual sequencing process.

## Local Setup

This project requires a Postgres database and uses `DATABASE_URL` to connect.

- Set `DATABASE_URL` (example):
  - `export DATABASE_URL='postgres://USER:PASSWORD@127.0.0.1:5432/sanger'`
- Run migrations:
  - `deno task db:migrate`
- Start dev server:
  - `deno task dev`

## 开发阶段：测试用户/实验员（无需外部鉴权）

真实环境下，本系统依赖上游鉴权在请求头注入：

- `x-current-user-name`
- `x-current-user-display-name`（可选）
- `x-current-user-role`（`user` / `technician`）

本地开发如果没有上游鉴权，可以开启开发兜底（仅用于测试）：

- `export SANGER_DEV_AUTH=1`

注意：开启 `SANGER_DEV_AUTH=1` 不会自动“默认登录”。必须通过 URL
参数显式指定测试身份，系统才会注入测试用户。

注入成功后，测试身份会写入 Cookie（仅本地开发用）。因此后续请求（包含上传 Excel
这种 POST 到 `/api/*` 的请求）不需要每次都带 `devName/devRole` 参数。

然后用 URL 参数切换角色：

- 普通用户：`/submit?devName=test_user&devDisplayName=测试用户&devRole=user`
- 实验员：`/manage/samples?devName=test_tech&devDisplayName=测试实验员&devRole=technician`

如果某个页面本身已经带了查询参数（例如 `/manage/labels?sampleCode=XXX`），追加
dev 参数要用 `&`，不要再写第二个 `?`：

- ✅ `/manage/labels?sampleCode=XXX&devName=test_tech&devRole=technician`
- ❌ `/manage/labels?sampleCode=XXX?devName=test_tech&devRole=technician`

If you see `password authentication failed for user "postgres"`, your
`DATABASE_URL` is pointing at a user/password Postgres doesn’t accept. Update it
to the correct credentials for your local Postgres instance.

## "上传列表"示例：

```
填写提示：填写前，请务必阅读红字“填写要求”，红色*号为必填									
"* 样品名称
务必用精简的英文字母或阿拉伯数字填写"	"* 样品类型
可选择质粒、菌株、PCR未纯化、PCR已纯化、其他类型"	"抗性
菌样必填"	载体名称	"片段长度
菌、质粒样品请填写插入片段长度；PCR样品片段长度必填"	样品备注	"* 测序要求
测通：片段小于800 bp，单向测通；大于800 bp，双向测通
双向：双向为两个测序反应"	"* 引物类型
通用引物请参考第二页“通用引物”表"	" 引物名称
必填，请明确标示正反向引物"	"引物序列
合成引物必填，自带引物非必填"
1	菌样	A+	PMD18-T	700		单向	通用	M13-47	
2	菌样	K+	PET28	700		单向	通用	T7	
3	菌样	A+	PMD18-T	700		单向	自带	F	
4	菌样	A+	PMD18-T	700		单向	合成	P	ATGC
5	PCR未纯化			700		单向	自带	F1	
6	PCR已纯化			700		单向	自带	R1	
7	菌样	A+	PMD19-T	900		双向	通用	M13-47	
7	菌样	A+	PMD19-T	900		双向	通用	M13-48	
8	菌样	K+	PET28	900		双向	通用	T7	
8	菌样	K+	PET28	900		双向	通用	T7-TER	
9	菌样	A+	PMD19-T	900		双向	自带	F	
9	菌样	A+	PMD19-T	900		双向	自带	R	
10	菌样	A+	PMD19-T	900		双向	合成	P1	ATGC
10	菌样	A+	PMD19-T	900		双向	合成	P2	ATGCATGC
11	PCR未纯化			900		双向	自带	F1	
11	PCR未纯化			900		双向	自带	R1	
12	PCR已纯化			900		测通	自带	F2	
12	PCR已纯化			900		测通	自带	R2
```

## "通用引物"示例：

```
通用引物名称	通用引物序列
1340R	CGGTGTGTGCAAGGAG
1405F	TGYACACACCGCCCGT
1492R	GGTTACCTTGTTACGACTT
1541R	AAGGAGGTGATCCAGCC
16F	AGAGTTTGATCCTGGCTCAG
17BASE	ACATCCACTTTGCCTTTCTC
2.0revprimer	AGGCGATTAAGTTGGGTA
```

## supabase

export
DATABASE_URL='postgresql://postgres.mrkmyudwhbcqmnjykaox:1UJuHZheRr3SNOIW@aws-1-ap-south-1.pooler.supabase.com:6543/postgres'
