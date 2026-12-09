import type { ContractRow } from "../../modules/contracts/contract.service";

export function ServiceContractTemplate({
  contract,
  contractCode,
}: {
  contract: ContractRow | null;
  contractCode: string;
}) {
  return (
    <div>
      <div className="contract-title">HỢP ĐỒNG CUNG CẤP DỊCH VỤ</div>
      <div style={{ textAlign: "center", fontWeight: "bold", fontSize: 16, marginBottom: 4 }}>
        CHO THUÊ PHẦN MỀM QUẢN LÝ NHÀ CHO THUÊ HMANAGERS
      </div>
      <div className="contract-subtitle">(Số: HDDV-HMANAGERS-{contractCode})</div>

      <div style={{ marginBottom: 12, fontSize: 14, fontStyle: "italic" }}>
        - Căn cứ Luật Thương Mại số 36/2005/QH11 của Nước Cộng hòa Xã hội Chủ nghĩa Việt Nam được Quốc hội
        thông qua ngày 14/06/2005.
        <br />- Căn cứ vào nhu cầu của chủ kinh doanh nhà cho thuê:{" "}
        <strong>{contract?.landlordName || "Chủ cơ sở nhà trọ"}</strong> và khả năng cung cấp giải pháp phần
        mềm quản lý của <strong>CÔNG TY TNHH GIẢI PHÁP THÔNG MINH HMANAGERS</strong>.
      </div>

      <div style={{ marginBottom: 14 }}>
        Hôm nay, ngày {new Date().getDate()} tháng {new Date().getMonth() + 1} năm {new Date().getFullYear()},
        Chúng tôi gồm có:
      </div>

      <div className="contract-section">
        <div className="contract-section-title">BÊN A (BÊN THUÊ PHẦN MỀM):</div>
        <div className="contract-row">
          <span className="contract-label">Họ và tên:</span>
          <span>
            <strong>{contract?.landlordName || "Chủ nhà kinh doanh"}</strong>
          </span>
        </div>
        <div className="contract-row">
          <span className="contract-label">Số điện thoại:</span>
          <span>{contract?.landlordPhone || "0912 345 678"}</span>
        </div>
        <div className="contract-row">
          <span className="contract-label">Cơ sở nhà trọ:</span>
          <span>{contract?.propertyName || "Hệ thống nhà trọ & căn hộ cho thuê"}</span>
        </div>
        <div className="contract-row">
          <span className="contract-label">Địa chỉ:</span>
          <span>{contract?.propertyAddress || "Hà Nội / TP. Hồ Chí Minh"}</span>
        </div>
      </div>

      <div className="contract-section">
        <div className="contract-section-title">BÊN B (BÊN CHO THUÊ PHẦN MỀM):</div>
        <div className="contract-row">
          <span className="contract-label">Tổ chức:</span>
          <span>
            <strong>CÔNG TY TNHH GIẢI PHÁP THÔNG MINH HMANAGERS</strong>
          </span>
        </div>
        <div className="contract-row">
          <span className="contract-label">Mã số thuế:</span>
          <span>0318272823</span>
        </div>
        <div className="contract-row">
          <span className="contract-label">Địa chỉ trụ sở:</span>
          <span>Tòa nhà Công nghệ HManagers, TP. Hà Nội — TP. Hồ Chí Minh</span>
        </div>
        <div className="contract-row">
          <span className="contract-label">Đại diện:</span>
          <span>
            <strong>ĐOÀN VĂN QUỐC</strong> — Giám đốc Điều hành
          </span>
        </div>
        <div className="contract-row">
          <span className="contract-label">Điện thoại / Hotline:</span>
          <span>0965 227 453 • Email: support@hmanagers.vn</span>
        </div>
        <div className="contract-row">
          <span className="contract-label">Tài khoản ngân hàng:</span>
          <span>
            <strong>588288611</strong> — Ngân hàng TMCP Quân Đội (MB Bank)
          </span>
        </div>
      </div>

      <div style={{ marginBottom: 14 }}>
        Sau khi thỏa thuận, các bên cùng thống nhất ký kết Hợp đồng cung cấp dịch vụ cho thuê phần mềm quản
        lý nhà cho thuê HManagers với các điều khoản sau:
      </div>

      <div className="contract-section print-avoid-break">
        <div className="contract-section-title">ĐIỀU 1: NỘI DUNG HỢP ĐỒNG &amp; PHẠM VI HỆ THỐNG</div>
        <div>1.1. Thời hạn Hợp đồng: 12 tháng kể từ ngày ký kết và tự động gia hạn theo chu kỳ dịch vụ.</div>
        <div>
          1.2. Trong thời gian hợp đồng, Bên B cung cấp dịch vụ cho thuê phần mềm quản lý nhà cho thuê
          HManagers với các phân hệ nghiệp vụ cốt lõi:
          <ul style={{ margin: "6px 0 6px 20px", padding: 0 }}>
            <li>
              <strong>Quản lý Nhà cho thuê &amp; Phân cấp không gian:</strong> Quản lý đa cơ sở, phân chia sơ đồ theo Tầng/Lầu và Dãy phòng.
            </li>
            <li>
              <strong>Quản lý Phòng trọ:</strong> Mô tả chi tiết diện tích, đơn giá, kiểm kê nội thất/tiện nghi, trạng thái Sẵn sàng / Đang ở / Bảo trì.
            </li>
            <li>
              <strong>Quản lý Hợp đồng thuê:</strong> Lập, lưu trữ hợp đồng thuê, bàn giao tài sản, thanh lý trừ hư hao và in hợp đồng chuẩn A4.
            </li>
            <li>
              <strong>Quản lý Khách hàng &amp; Cư dân:</strong> Lưu trữ hồ sơ định danh CCCD 2 mặt, quê quán/thường trú hỗ trợ khai báo tạm trú CT01.
            </li>
            <li>
              <strong>Quản lý Điện, Nước &amp; Hóa đơn VietQR:</strong> Ghi chỉ số công tơ, lập hóa đơn hàng loạt và tự động sinh mã VietQR Napas.
            </li>
            <li>
              <strong>Sổ quỹ Thu / Chi &amp; Bảo mật:</strong> Theo dõi dòng tiền, lợi nhuận ròng, phân quyền RBAC và mã hóa dữ liệu.
            </li>
          </ul>
        </div>
      </div>

      <div className="contract-section print-avoid-break">
        <div className="contract-section-title">ĐIỀU 2: TRÁCH NHIỆM CỦA CÁC BÊN</div>
        <div>
          2.1. <strong>Trách nhiệm Bên B:</strong> Cung cấp hệ thống ổn định (Uptime &ge; 99.5%), sao lưu dữ liệu
          định kỳ hàng tháng và bảo mật dữ liệu Bên A.
        </div>
        <div>
          2.2. <strong>Trách nhiệm Bên A:</strong> Sử dụng phần mềm đúng mục đích quản lý nhà trọ và thanh toán
          phí dịch vụ đúng hạn theo gói thuê bao.
        </div>
      </div>

      <div className="contract-section print-avoid-break">
        <div className="contract-section-title">ĐIỀU 3: PHÍ DỊCH VỤ &amp; BẢN QUYỀN</div>
        <div>
          3.1. Thanh toán qua chuyển khoản ngân hàng MB Bank — STK <strong>588288611</strong> — Nội dung:{" "}
          <strong>HDDV-{contractCode}</strong>.
        </div>
        <div>
          3.2. Bản quyền phần mềm thuộc Bên B; Bên A không được sao chép mã nguồn hoặc chuyển giao cho bên
          thứ ba khi chưa có sự đồng ý bằng văn bản.
        </div>
      </div>

      <div className="contract-section print-avoid-break">
        <div className="contract-section-title">ĐIỀU 4: HIỆU LỰC &amp; ĐIỀU KHOẢN CHUNG</div>
        <div>
          4.1. Hợp đồng có hiệu lực kể từ ngày ký và được lập thành 03 bản có giá trị pháp lý như nhau (Bên A
          01 bản, Bên B 01 bản, 01 bản lưu trữ điện tử trên HManagers).
        </div>
      </div>

      <div className="contract-signature-grid">
        <div>
          <div className="contract-signature-title">ĐẠI DIỆN BÊN A</div>
          <div className="contract-signature-sub">(Ký và ghi rõ họ tên)</div>
          <div style={{ height: 60 }} />
          <div>
            <strong>{contract?.landlordName || "Chủ nhà kinh doanh"}</strong>
          </div>
        </div>

        <div>
          <div className="contract-signature-title">ĐẠI DIỆN BÊN B</div>
          <div className="contract-signature-sub">(Ký tên và đóng dấu)</div>
          <div style={{ height: 60 }} />
          <div>
            <strong>Đoàn Văn Quốc</strong>
            <br />
            <span style={{ fontSize: 13, fontStyle: "italic", color: "#6b7280" }}>
              Giám đốc CTY Giải pháp Thông minh HManagers
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
