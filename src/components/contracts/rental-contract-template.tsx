import type { ContractRow } from "../../modules/contracts/contract.service";
import { formatPhoneNumber, money } from "../../utils/format";
import { numberToVietnameseWords } from "../../utils/vietnamese-currency-words";

export function RentalContractTemplate({
  contract,
  contractCode,
}: {
  contract: ContractRow;
  contractCode: string;
}) {
  const primaryTenant = contract.tenants?.[0];

  return (
    <div>
      <div className="contract-title">HỢP ĐỒNG THUÊ PHÒNG TRỌ</div>
      <div className="contract-subtitle">
        (Số: HĐ-{contractCode} • Căn cứ theo quy định của Bộ luật Dân sự)
      </div>

      <div style={{ marginBottom: 16 }}>
        Hôm nay, ngày {new Date(contract.startDate).getDate()} tháng{" "}
        {new Date(contract.startDate).getMonth() + 1} năm {new Date(contract.startDate).getFullYear()}, tại
        địa chỉ: <strong>{contract.propertyAddress || contract.propertyName}</strong>, hai bên chúng tôi
        gồm có:
      </div>

      <div className="contract-section">
        <div className="contract-section-title">BÊN A (BÊN CHO THUÊ):</div>
        <div className="contract-row">
          <span className="contract-label">Họ và tên:</span>
          <span>
            <strong>{contract.landlordName || "Ban Quản Lý Tòa Nhà"}</strong>
          </span>
        </div>
        <div className="contract-row">
          <span className="contract-label">Số điện thoại:</span>
          <span>{contract.landlordPhone || "—"}</span>
        </div>
        <div className="contract-row">
          <span className="contract-label">Cơ sở nhà trọ:</span>
          <span>{contract.propertyName}</span>
        </div>
        <div className="contract-row">
          <span className="contract-label">Địa chỉ:</span>
          <span>{contract.propertyAddress || "—"}</span>
        </div>
      </div>

      <div className="contract-section">
        <div className="contract-section-title">BÊN B (BÊN THUÊ PHÒNG):</div>
        {contract.tenants && contract.tenants.length > 0 ? (
          contract.tenants.map((t, idx) => {
            const legacyTenant = t as typeof t & { name?: string; nationalId?: string | null };
            return (
              <div
                key={t.id}
                style={{
                  marginBottom: idx > 0 ? 8 : 4,
                  paddingLeft: contract.tenants.length > 1 ? 12 : 0,
                  borderLeft: contract.tenants.length > 1 ? "2px solid #e5e7eb" : "none",
                }}
              >
                <div className="contract-row">
                  <span className="contract-label">
                    {contract.tenants.length > 1 ? `Người thuê ${idx + 1}:` : "Họ và tên:"}
                  </span>
                  <span>
                    <strong>{t.fullName || legacyTenant.name}</strong>
                  </span>
                </div>
                <div className="contract-row">
                  <span className="contract-label">Số điện thoại:</span>
                  <span>{t.phone ? formatPhoneNumber(t.phone) : "—"}</span>
                </div>
                <div className="contract-row">
                  <span className="contract-label">Số CCCD/CMND:</span>
                  <span>{t.citizenId || legacyTenant.nationalId || "—"}</span>
                </div>
              </div>
            );
          })
        ) : (
          <div>
            <div className="contract-row">
              <span className="contract-label">Họ và tên:</span>
              <span>...........................................................................................</span>
            </div>
            <div className="contract-row">
              <span className="contract-label">Số điện thoại:</span>
              <span>...........................................................................................</span>
            </div>
            <div className="contract-row">
              <span className="contract-label">Số CCCD/CMND:</span>
              <span>...........................................................................................</span>
            </div>
          </div>
        )}
      </div>

      <div style={{ marginBottom: 14 }}>
        Hai bên cùng thỏa thuận và thống nhất ký kết Hợp đồng thuê phòng trọ với các điều khoản cụ thể sau đây:
      </div>

      <div className="contract-section">
        <div className="contract-section-title">ĐIỀU 1: ĐỐI TƯỢNG VÀ THỜI HẠN THUÊ</div>
        <div>
          1.1. Bên A đồng ý cho Bên B thuê phòng số: <strong>{contract.roomNumber}</strong>, thuộc tòa nhà
          trọ: <strong>{contract.propertyName}</strong>.
        </div>
        <div>1.2. Mục đích thuê: Dùng làm nơi ở sinh hoạt hợp pháp của Bên B.</div>
        <div>
          1.3. Thời hạn thuê: Từ ngày{" "}
          <strong>{new Date(contract.startDate).toLocaleDateString("vi-VN")}</strong>
          {contract.endDate
            ? ` đến ngày ${new Date(contract.endDate).toLocaleDateString("vi-VN")}.`
            : " cho đến khi hai bên có thỏa thuận chấm dứt hợp đồng."}
        </div>
        {contract.handoverInventory && (
          <div style={{ marginTop: 4 }}>
            1.4. <strong>Biên bản bàn giao tài sản phòng:</strong> {contract.handoverInventory}
          </div>
        )}
      </div>

      <div className="contract-section">
        <div className="contract-section-title">ĐIỀU 2: GIÁ THUÊ VÀ TIỀN ĐẶT CỌC</div>
        <div>
          2.1. Giá thuê phòng là:{" "}
          <strong>
            {money.format(
              Number(
                contract.monthlyRentSnapshot ??
                  (contract as ContractRow & { monthlyRent?: number }).monthlyRent ??
                  0,
              ),
            )}{" "}
            / tháng
          </strong>
          .
        </div>
        <div style={{ fontStyle: "italic", paddingLeft: 16 }}>
          (Bằng chữ:{" "}
          {numberToVietnameseWords(
            Number(
              contract.monthlyRentSnapshot ??
                (contract as ContractRow & { monthlyRent?: number }).monthlyRent ??
                0,
            ),
          )}
          )
        </div>
        <div>
          2.2. Tiền đặt cọc bảo đảm là:{" "}
          <strong>
            {money.format(
              Number(
                contract.depositSnapshot ??
                  (contract as ContractRow & { depositAmount?: number }).depositAmount ??
                  0,
              ),
            )}
          </strong>
          .
        </div>
        <div style={{ fontStyle: "italic", paddingLeft: 16 }}>
          (Bằng chữ:{" "}
          {numberToVietnameseWords(
            Number(
              contract.depositSnapshot ??
                (contract as ContractRow & { depositAmount?: number }).depositAmount ??
                0,
            ),
          )}
          )
        </div>
        <div>
          2.3. Khoản tiền cọc được Bên B bàn giao cho Bên A ngay khi ký hợp đồng và sẽ được hoàn trả đầy đủ
          cho Bên B khi kết thúc hợp đồng sau khi trừ đi các chi phí chưa thanh toán hoặc hư hao trang thiết
          bị (nếu có).
        </div>
        <div>
          2.4. Thời hạn đóng tiền phòng: Định kỳ {contract.paymentCycleMonths || 1} tháng/lần, từ ngày 01 đến
          ngày 05 đầu kỳ qua chuyển khoản VietQR Napas hoặc tiền mặt.
        </div>
      </div>

      <div className="contract-section">
        <div className="contract-section-title">ĐIỀU 3: CHI PHÍ ĐIỆN, NƯỚC VÀ DỊCH VỤ</div>
        <div>
          3.1. Tiền điện sinh hoạt và tiền nước được tính theo chỉ số đồng hồ công tơ riêng của phòng nhân
          với đơn giá niêm yết của nhà trọ tại thời điểm lập hóa đơn.
        </div>
        <div>
          3.2. Bên B có nghĩa vụ thanh toán đầy đủ các khoản tiền dịch vụ (rác, wifi, vệ sinh) cùng kỳ đóng
          tiền phòng hàng tháng.
        </div>
      </div>

      <div className="contract-section">
        <div className="contract-section-title">ĐIỀU 4: NGHĨA VỤ VÀ TRÁCH NHIỆM HAI BÊN</div>
        <div>
          4.1. <strong>Trách nhiệm Bên A:</strong> Bàn giao phòng và các trang thiết bị kèm theo đúng tình
          trạng sẵn sàng sử dụng; bảo đảm quyền sử dụng phòng riêng tư và hợp pháp cho Bên B; hỗ trợ khắc
          phục các sự cố hỏng hóc kỹ thuật chung.
        </div>
        <div>
          4.2. <strong>Trách nhiệm Bên B:</strong> Sử dụng phòng đúng mục đích; giữ gìn vệ sinh và bảo quản
          trang thiết bị; chấp hành nghiêm chỉnh quy định an ninh trật tự, tạm trú tạm vắng và phòng cháy
          chữa cháy (PCCC); không tàng trữ chất cấm hoặc gây mất trật tự ảnh hưởng xung quanh.
        </div>
      </div>

      <div className="contract-section">
        <div className="contract-section-title">ĐIỀU 5: ĐIỀU KHOẢN CHUNG</div>
        <div>
          5.1. Hai bên cam kết thực hiện đúng các điều khoản trong hợp đồng. Trường hợp bên nào muốn đơn
          phương chấm dứt hợp đồng trước hạn phải thông báo trước ít nhất 30 ngày.
        </div>
        <div>
          5.2. Hợp đồng này được lập thành 02 (hai) bản có giá trị pháp lý như nhau, mỗi bên giữ 01 (một) bản
          để cùng thực hiện.
        </div>
      </div>

      <div className="contract-signature-grid">
        <div>
          <div className="contract-signature-title">ĐẠI DIỆN BÊN A</div>
          <div className="contract-signature-sub">(Ký và ghi rõ họ tên)</div>
          <div style={{ fontWeight: "bold" }}>{contract.landlordName || "Chủ nhà"}</div>
        </div>

        <div>
          <div className="contract-signature-title">ĐẠI DIỆN BÊN B</div>
          <div className="contract-signature-sub">(Ký và ghi rõ họ tên)</div>
          <div style={{ fontWeight: "bold" }}>{primaryTenant?.fullName || "Khách thuê"}</div>
        </div>
      </div>
    </div>
  );
}
