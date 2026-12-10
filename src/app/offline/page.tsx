import Link from "next/link";

export default function OfflinePage() {
  return (
    <main className="main-container" style={{ maxWidth: 520, margin: "64px auto", textAlign: "center" }}>
      <div className="card" style={{ padding: 32 }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 700, marginBottom: 10 }}>
          Bạn đang ngoại tuyến
        </h1>
        <p className="text-muted" style={{ fontSize: "0.9rem", lineHeight: 1.6, marginBottom: 20 }}>
          Kết nối mạng tạm thời gián đoạn. Vui lòng kiểm tra Wi-Fi hoặc 4G rồi tải lại trang HManagers.
        </p>
        <Link href="/" className="btn-primary" style={{ display: "inline-block" }}>
          Thử kết nối lại
        </Link>
      </div>
    </main>
  );
}
