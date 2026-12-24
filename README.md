# wedding

Turborepo monorepo (pnpm) gồm 2 app: `api` (NestJS) và `web` (Next.js). Cấu trúc theo cùng khuôn với `turbo-base`.

## Cấu trúc

```text
.
├── apps/
│   ├── api/                    # NestJS 12 API (ESM, cổng 3001)
│   └── web/                    # Next.js 16 app (cổng 3000)
├── packages/
│   ├── db/                     # @repo/db – Prisma schema, seed, client; ./nest: PrismaModule/Service/Filter
│   ├── nest-common/            # @repo/nest-common – decorator field (class-validator) cho DTO của Nest
│   ├── types/                  # @repo/types – interface + enum cho FE (sinh từ Prisma) + request/response viết tay
│   ├── ui/                     # @repo/ui – component React/shadcn, globals.css
│   ├── utils/                  # @repo/utils – hàm thuần dùng chung api ↔ web (lịch cưới, giờ VN)
│   └── tooling/
│       ├── eslint-config/      # @repo/eslint-config – base, next, react, nest
│       └── typescript-config/  # @repo/typescript-config – base, nextjs, nestjs, react-library
├── deploy/                     # Dockerfile cho từng app (compose chạy trên server nằm ở /srv/wedding)
├── turbo.json                  # pipeline task của Turborepo
└── pnpm-workspace.yaml         # workspace + catalog phiên bản dùng chung
```

Quy ước:

- `apps/*` là thứ chạy và deploy được. App không import lẫn nhau.
- `packages/*` là thư viện nội bộ `@repo/<tên>`, khai báo bằng `"workspace:*"`. Cấu hình dùng chung nằm trong `packages/tooling/*`.
- Package có `build` (db, nest-common, utils) xuất ra `dist/`. `types` và `ui` export thẳng source TypeScript (web transpile qua `transpilePackages`).
- `api` chỉ được `import type` từ `@repo/types` (Node không chạy được file `.ts` trong package). Enum lúc runtime ở api lấy từ `@repo/db`.
- Phiên bản dùng chung khai báo một lần trong `catalog:` của `pnpm-workspace.yaml`, package tham chiếu bằng `"catalog:"`.

```text
web ──► types, utils, ui
api ──► db, db/nest, nest-common, utils   (+ type-only: types)
```

## Bắt đầu

Yêu cầu Node >= 24 và pnpm 11.

```sh
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
cp packages/db/.env.example packages/db/.env

pnpm infra:up       # = pnpm infra:up của ../turbo: PostgreSQL, Redis, RustFS dùng chung với turbo
pnpm db:migrate     # chạy migration + generate client và types
pnpm db:seed
pnpm dev            # chạy api + web
```

### Môi trường: chỉ local và prod (như turbo)

|          | Local                                                        | Prod (`maitinh-nguyenhanh.love`)                                               |
| -------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| Hạ tầng  | container `turbo-base` của repo `../turbo` (`pnpm infra:up`) | stack `infra` trên server (`infra-postgres-1`, `infra-rustfs-1`), proxy `edge` |
| Postgres | `app` / `app`, schema `wedding`                              | `postgres` / `postgres`, schema `wedding`                                      |
| RustFS   | bucket `wedding` (api tự tạo), key dev của turbo             | bucket `wedding`                                                               |
| Compose  | –                                                            | `/srv/wedding/docker-compose.yaml` + `.env` (trên server, không trong repo)    |
| Deploy   | –                                                            | push `main` → CI build image → `ssh … sha-<sha>` chạy `/srv/wedding/deploy.sh` |

`.env` local **không** trỏ lên DB / S3 của server.

### Đăng nhập admin bằng Google

Chỉ email đã có trong `admin_users` (Google xác nhận email) vào được, không tạo tài khoản mới. Bật khi đặt cả `OAUTH_GOOGLE_CLIENT_ID` và `OAUTH_GOOGLE_CLIENT_SECRET` (local: `apps/api/.env`; prod: `/srv/wedding/.env`). Redirect URI khai báo ở Google Cloud Console: `<PUBLIC_API_URL>/admin/auth/google/callback` (local `http://localhost:3001/…`, prod `https://api.maitinh-nguyenhanh.love/…`).

### PostgreSQL: một account, mỗi app một schema

Các app (wedding, turbo, …) dùng chung một user/database Postgres và chỉ tách nhau bằng schema, chọn qua `?schema=` trong `DATABASE_URL`:

```text
postgresql://postgres:<mật khẩu>@127.0.0.1:5432/postgres?schema=wedding
```

- `prisma migrate` tự tạo schema nếu chưa có.
- Lúc chạy, `createAdapter` (`@repo/db`) đọc `?schema=` và truyền cho `PrismaPg`.
- Trên server, đặt `POSTGRES_SCHEMA` trong `/srv/wedding/.env` (mặc định `wedding`).

## Lệnh thường dùng

| Lệnh                               | Việc                                                          |
| ---------------------------------- | ------------------------------------------------------------- |
| `pnpm dev` / `dev:api` / `dev:web` | Chạy dev mọi app hoặc một app                                 |
| `pnpm build`                       | Build mọi app và package                                      |
| `pnpm lint` / `pnpm check-types`   | Lint và kiểm tra kiểu                                         |
| `pnpm test`                        | Chạy test                                                     |
| `pnpm db:generate`                 | Sinh Prisma client cho api (`packages/db/src/generated`)      |
| `pnpm db:types`                    | Sinh interface + enum cho FE (`packages/types/src/generated`) |
| `pnpm db:migrate`                  | Tạo và chạy migration ở local (kèm generate)                  |
| `pnpm db:deploy`                   | Chạy các migration còn thiếu (prod chạy lệnh này khi deploy)  |
| `pnpm db:check`                    | Kiểm tra DB có khớp schema không                              |
| `pnpm db:studio`                   | Mở Prisma Studio                                              |
| `pnpm infra:up` / `infra:down`     | Bật/tắt hạ tầng Docker của turbo-base (`../turbo`)            |

## Kiểu dữ liệu cho FE

Prisma schema là nguồn duy nhất cho hình dạng model.

```text
packages/db/prisma/schema.prisma
  ├─ generator client  → packages/db/src/generated     (PrismaClient cho api, không commit, chạy trong build)
  └─ generator types   → packages/types/src/generated  (interface JSON + enum cho web, có commit)
```

- Generator `types` nằm ở `packages/db/prisma/generators/types.ts`. Nó sinh interface theo dạng JSON mà api gửi: `DateTime` và `BigInt` thành `string`, quan hệ là field optional.
- Đổi schema thì chạy `pnpm db:migrate --name <thay_doi>` rồi commit thư mục migration mới và `packages/types/src/generated`. Không sửa tay file sinh ra, không sửa migration đã chạy.
- Response cho web viết trong `packages/types/src/responses.ts` bằng model sinh ra, ví dụ `With<Event, { tables: Table[] }>`.
- Api giữ object `include`/`select` của Prisma và kiểu `*Data` trong `apps/api/src/common/responses.ts`. Cuối file có phép kiểm tra lúc biên dịch: nếu dữ liệu api trả về không khớp kiểu của web thì `check-types` báo lỗi.

## Thêm package nội bộ mới

1. Tạo `packages/<tên>/package.json` với `"name": "@repo/<tên>"` và các script `build`, `lint`, `check-types`.
2. Kế thừa tsconfig từ `@repo/typescript-config` và eslint từ `@repo/eslint-config`. Phiên bản thư viện dùng `"catalog:"`.
3. Thêm `"@repo/<tên>": "workspace:*"` vào app cần dùng, rồi `pnpm install`.

## Docker

Mỗi app có một Dockerfile trong `deploy/`, dùng `turbo prune` để chỉ cài phụ thuộc của app đó. Build từ root:

```sh
docker build -f deploy/api.Dockerfile -t wedding-api .
docker build -f deploy/web.Dockerfile -t wedding-web .
```
