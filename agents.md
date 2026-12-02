# Agents Guidelines

- Sau mỗi lần thực hiện thay đổi, cần tạo một Commit Git tương ứng để theo dõi và hoàn tác sau này
- Sau mỗi lần thay đổi, cần phải viết hoặc cập nhật các bài kiểm tra liên quan, tất cả các kiểm tra và xác minh phải được thông qua trước khi bàn giao cho người dùng

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
