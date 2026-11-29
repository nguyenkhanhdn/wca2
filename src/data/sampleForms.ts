export interface SampleFormField {
  label: string;
  sampleValue: string;
  blankLines?: number;
  checkboxOptions?: string[];
  citizenMustFill: boolean;
  fillHint?: string;
}

export interface SampleFormSection {
  heading: string;
  fields: SampleFormField[];
}

export interface SampleFormTemplate {
  serviceId: string;
  formCode: string;
  officialFormRef?: string;
  title: string;
  subtitle: string;
  legalNote: string;
  declarationText?: string;
  elderlyTip: string;
  spokenTip: string;
  hasBlankPrintableForm: boolean;
  signatureLabel: string;
  sampleSignerName?: string;
  sections: SampleFormSection[];
}

export const SAMPLE_FORMS_BY_SERVICE: Record<string, SampleFormTemplate> = {
  'srv-khai-sinh': {
    serviceId: 'srv-khai-sinh',
    formCode: 'Mẫu TK-ĐKKS (Thông tư 04/2020/TT-BTP & 04/2024/TT-BTP)',
    officialFormRef: 'Mẫu số: TK-ĐKKS',
    title: 'TỜ KHAI ĐĂNG KÝ KHAI SINH',
    subtitle: 'Kính gửi: Ủy ban nhân dân phường Sơn Trà, thành phố Đà Nẵng',
    legalNote: 'Ban hành kèm theo Thông tư số 04/2020/TT-BTP và sửa đổi tại Thông tư số 04/2024/TT-BTP của Bộ Tư pháp',
    declarationText:
      'Tôi cam đoan những nội dung khai trên đây là đúng sự thật và chịu trách nhiệm trước pháp luật về lời khai của mình.',
    elderlyTip:
      'Bác chỉ cần mang theo Giấy chứng sinh của cháu và Căn cước công dân. Quầy Hướng dẫn (Đ/c Phạm Duy Đại) sẽ in sẵn tờ khai và điền giúp Bác, Bác chỉ kiểm tra lại họ tên cháu cho đúng rồi ký tên ở cuối tờ.',
    spokenTip:
      'Thưa Bác, đây là mẫu Tờ khai đăng ký khai sinh theo đúng quy định Bộ Tư pháp. Bác chỉ cần chú ý 3 phần: Thông tin người đi khai sinh ở phần 1, thông tin của cháu bé và cha mẹ ở phần 2, phần tích chọn liên thông BHYT ở phần 3 rồi ký tên ở cuối tờ.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Người yêu cầu (Ký, ghi rõ họ tên)',
    sampleSignerName: 'Nguyễn Văn Hùng',
    sections: [
      {
        heading: '1. Thông tin người yêu cầu đăng ký khai sinh',
        fields: [
          {
            label: 'Họ, chữ đệm, tên người yêu cầu',
            sampleValue: 'NGUYỄN VĂN HÙNG',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Viết chữ IN HOA có dấu đúng theo thẻ Căn cước công dân'
          },
          {
            label: 'Nơi cư trú',
            sampleValue: 'Tổ 12, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Ghi địa chỉ thường trú hoặc tạm trú hiện tại'
          },
          {
            label: 'Giấy tờ tùy thân (Loại giấy tờ, số, ngày cấp, cơ quan cấp)',
            sampleValue: 'CCCD số 0480 6500 1289, cấp ngày 12/08/2021 tại Cục CSQLHC về TTXH',
            blankLines: 2,
            citizenMustFill: true,
            fillHint: 'Xuất trình bản chính CCCD hoặc VNeID mức 2 để cán bộ đối chiếu'
          },
          {
            label: 'Quan hệ với người được khai sinh',
            sampleValue: 'Ông nội (hoặc Cha / Mẹ / Bà ngoại)',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Ông, bà đi khai sinh cho cháu ghi rõ Ông nội / Bà ngoại'
          }
        ]
      },
      {
        heading: '2. Thông tin người được đăng ký khai sinh (Cháu bé)',
        fields: [
          {
            label: 'Họ, chữ đệm, tên',
            sampleValue: 'NGUYỄN MINH KHANG',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Kiểm tra thật kỹ chính tả tên cháu trước khi cán bộ vào sổ'
          },
          {
            label: 'Ngày, tháng, năm sinh (ghi bằng số)',
            sampleValue: '15 / 11 / 2026',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Ghi đúng theo Giấy chứng sinh của bệnh viện'
          },
          {
            label: 'Ngày, tháng, năm sinh (ghi bằng chữ)',
            sampleValue: 'Ngày mười lăm tháng mười một năm hai nghìn không trăm hai mươi sáu',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Giới tính',
            sampleValue: 'Nam',
            checkboxOptions: ['Nam', 'Nữ'],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Dân tộc',
            sampleValue: 'Kinh',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Quốc tịch',
            sampleValue: 'Việt Nam',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Nơi sinh',
            sampleValue: 'Bệnh viện Phụ sản - Nhi Đà Nẵng, thành phố Đà Nẵng',
            blankLines: 2,
            citizenMustFill: false,
            fillHint: 'Cán bộ Ô số 1 hỗ trợ đối chiếu từ Giấy chứng sinh'
          },
          {
            label: 'Quê quán',
            sampleValue: 'Phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Họ, chữ đệm, tên người Mẹ (Năm sinh, Dân tộc, Quốc tịch, Nơi cư trú)',
            sampleValue: 'Trần Thị Lan · Sinh năm: 1995 · Kinh · Việt Nam · Tổ 12, P. Sơn Trà, TP. Đà Nẵng',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Họ, chữ đệm, tên người Cha (Năm sinh, Dân tộc, Quốc tịch, Nơi cư trú)',
            sampleValue: 'Nguyễn Minh Tuấn · Sinh năm: 1993 · Kinh · Việt Nam · Tổ 12, P. Sơn Trà, TP. Đà Nẵng',
            blankLines: 2,
            citizenMustFill: true,
            fillHint: 'Nếu cha mẹ đã đăng ký kết hôn thì điền đủ cả hai'
          }
        ]
      },
      {
        heading: '3. Đề nghị cấp bản sao & Thực hiện liên thông 3 trong 1',
        fields: [
          {
            label: 'Đề nghị cấp bản sao Trích lục khai sinh & Liên thông thủ tục',
            sampleValue: 'Thực hiện liên thông (Khai sinh - Đăng ký thường trú - Cấp thẻ BHYT) · Đề nghị cấp 02 bản sao',
            checkboxOptions: [
              'Có đề nghị cấp bản sao Trích lục khai sinh (Số lượng: ...... bản)',
              'Thực hiện liên thông: Khai sinh - Đăng ký thường trú - Cấp thẻ BHYT cho trẻ dưới 6 tuổi'
            ],
            blankLines: 0,
            citizenMustFill: false,
            fillHint: 'Cán bộ Ô số 1 sẽ hỗ trợ tích chọn để cháu được cấp thẻ BHYT miễn phí ngay'
          }
        ]
      }
    ]
  },

  'srv-ket-hon': {
    serviceId: 'srv-ket-hon',
    formCode: 'Mẫu TK-ĐKKH (Thông tư 04/2020/TT-BTP & 04/2024/TT-BTP)',
    officialFormRef: 'Mẫu số: TK-ĐKKH',
    title: 'TỜ KHAI ĐĂNG KÝ KẾT HÔN',
    subtitle: 'Kính gửi: Ủy ban nhân dân phường Sơn Trà, thành phố Đà Nẵng',
    legalNote: 'Ban hành kèm theo Thông tư số 04/2020/TT-BTP và sửa đổi tại Thông tư số 04/2024/TT-BTP của Bộ Tư pháp',
    declarationText:
      'Chúng tôi cam đoan những lời khai trên đây là đúng sự thật, việc kết hôn của chúng tôi là tự nguyện, không vi phạm quy định của Luật Hôn nhân và gia đình.',
    elderlyTip:
      'Hai bên nam và nữ cùng điền chung một tờ khai này hoặc kê khai trực tiếp tại Ô số 1. Cả hai phải có mặt trực tiếp để cùng ký tên trước mặt cán bộ Tư pháp.',
    spokenTip:
      'Thưa Bác và anh chị, mẫu Tờ khai đăng ký kết hôn gồm thông tin Bên nữ và Bên nam tách bạch rõ từng mục: họ tên, ngày sinh, dân tộc, quốc tịch, nơi cư trú, số căn cước và kết hôn lần thứ mấy. Sau khi điền đủ, cả hai bên cùng ký ở cuối tờ trước mặt cán bộ Ô số 1.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Hai bên nam, nữ cùng ký, ghi rõ họ tên',
    sampleSignerName: 'Lê Thị Mai Anh & Trần Quốc Bảo',
    sections: [
      {
        heading: '1. Thông tin Bên nữ',
        fields: [
          {
            label: 'Họ, chữ đệm, tên Bên nữ',
            sampleValue: 'LÊ THỊ MAI ANH',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Viết chữ IN HOA có dấu đúng theo CCCD'
          },
          {
            label: 'Ngày, tháng, năm sinh (Bên nữ)',
            sampleValue: '20 / 05 / 1997',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Dân tộc / Quốc tịch (Bên nữ)',
            sampleValue: 'Dân tộc: Kinh · Quốc tịch: Việt Nam',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Nơi cư trú (Bên nữ)',
            sampleValue: 'Số 24 Nguyễn Phan Vinh, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Giấy tờ tùy thân (Số CCCD/Hộ chiếu, ngày cấp, nơi cấp)',
            sampleValue: 'CCCD số 0481 9700 2231, cấp ngày 14/06/2022 tại Cục CSQLHC về TTXH',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Kết hôn lần thứ mấy (Bên nữ)',
            sampleValue: 'Lần thứ nhất',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Nếu từng kết hôn và đã ly hôn thì ghi rõ lần thứ hai'
          }
        ]
      },
      {
        heading: '2. Thông tin Bên nam',
        fields: [
          {
            label: 'Họ, chữ đệm, tên Bên nam',
            sampleValue: 'TRẦN QUỐC BẢO',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Viết chữ IN HOA có dấu đúng theo CCCD'
          },
          {
            label: 'Ngày, tháng, năm sinh (Bên nam)',
            sampleValue: '10 / 09 / 1995',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Dân tộc / Quốc tịch (Bên nam)',
            sampleValue: 'Dân tộc: Kinh · Quốc tịch: Việt Nam',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Nơi cư trú (Bên nam)',
            sampleValue: 'Tổ 08, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Giấy tờ tùy thân (Số CCCD/Hộ chiếu, ngày cấp, nơi cấp)',
            sampleValue: 'CCCD số 0480 9500 5412, cấp ngày 10/08/2021 tại Cục CSQLHC về TTXH',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Kết hôn lần thứ mấy (Bên nam)',
            sampleValue: 'Lần thứ nhất',
            blankLines: 1,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '3. Đề nghị cấp bản sao Trích lục kết hôn',
        fields: [
          {
            label: 'Nhu cầu cấp bản sao Giấy chứng nhận / Trích lục kết hôn',
            sampleValue: 'Có đề nghị cấp bản sao Trích lục kết hôn (Số lượng: 02 bản)',
            checkboxOptions: [
              'Không đề nghị cấp bản sao',
              'Có đề nghị cấp bản sao Trích lục kết hôn (Số lượng: ...... bản)'
            ],
            blankLines: 0,
            citizenMustFill: false
          }
        ]
      }
    ]
  },

  'srv-khai-tu': {
    serviceId: 'srv-khai-tu',
    formCode: 'Mẫu TK-ĐKKT (Thông tư 04/2020/TT-BTP & 04/2024/TT-BTP)',
    officialFormRef: 'Mẫu số: TK-ĐKKT',
    title: 'TỜ KHAI ĐĂNG KÝ KHAI TỬ',
    subtitle: 'Kính gửi: Ủy ban nhân dân phường Sơn Trà, thành phố Đà Nẵng',
    legalNote: 'Ban hành kèm theo Thông tư số 04/2020/TT-BTP và sửa đổi tại Thông tư số 04/2024/TT-BTP của Bộ Tư pháp',
    declarationText:
      'Tôi cam đoan những nội dung khai trên đây là đúng sự thật và chịu trách nhiệm trước pháp luật về lời khai của mình.',
    elderlyTip:
      'Gia đình chỉ cần mang Giấy báo tử và CCCD của người mất đến Ô số 1. Cán bộ Đinh Phú Thịnh sẽ hỗ trợ điền toàn bộ tờ khai và hướng dẫn luôn thủ tục xóa thường trú, hưởng mai táng phí.',
    spokenTip:
      'Thưa Bác, khi đi làm khai tử, gia đình có thể in sẵn mẫu này hoặc đến trực tiếp Ô số 1 để cán bộ dựa vào Giấy báo tử lập tờ khai giúp gia đình, người thân chỉ kiểm tra lại giờ mất, ngày mất cho chính xác rồi ký xác nhận.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Người yêu cầu (Ký, ghi rõ họ tên)',
    sampleSignerName: 'Phạm Văn Minh',
    sections: [
      {
        heading: '1. Thông tin người yêu cầu đăng ký khai tử',
        fields: [
          {
            label: 'Họ, chữ đệm, tên người yêu cầu',
            sampleValue: 'PHẠM VĂN MINH',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Nơi cư trú',
            sampleValue: 'Tổ 14, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Giấy tờ tùy thân (Số CCCD, ngày cấp, cơ quan cấp)',
            sampleValue: 'CCCD số 0480 7800 3310, cấp ngày 18/05/2021 tại Cục CSQLHC về TTXH',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Quan hệ với người đã chết',
            sampleValue: 'Con đẻ (hoặc Vợ / Chồng / Người thân thích)',
            blankLines: 1,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '2. Thông tin người đã chết',
        fields: [
          {
            label: 'Họ, chữ đệm, tên người đã chết',
            sampleValue: 'PHẠM VĂN TÁM',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Ghi đúng theo Giấy báo tử và CCCD của người mất'
          },
          {
            label: 'Giới tính',
            sampleValue: 'Nam',
            checkboxOptions: ['Nam', 'Nữ'],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Ngày, tháng, năm sinh',
            sampleValue: '04 / 02 / 1945',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Dân tộc / Quốc tịch',
            sampleValue: 'Dân tộc: Kinh · Quốc tịch: Việt Nam',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Nơi cư trú cuối cùng',
            sampleValue: 'Tổ 14, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Giấy tờ tùy thân của người đã chết (nếu có)',
            sampleValue: 'CCCD số 0480 4500 0192',
            blankLines: 1,
            citizenMustFill: false
          },
          {
            label: 'Đã chết vào lúc (giờ, phút, ngày, tháng, năm)',
            sampleValue: '06 giờ 30 phút, ngày 18 tháng 11 năm 2026',
            blankLines: 1,
            citizenMustFill: false,
            fillHint: 'Cán bộ điền đối chiếu chính xác theo Giấy báo tử'
          },
          {
            label: 'Nơi chết',
            sampleValue: 'Tại nhà riêng, Tổ 14, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 1,
            citizenMustFill: false
          },
          {
            label: 'Nguyên nhân chết & Số Giấy báo tử / Giấy tờ thay thế',
            sampleValue: 'Tuổi cao sức yếu · Theo Giấy báo tử số 112/GBT cấp ngày 18/11/2026',
            blankLines: 2,
            citizenMustFill: false
          }
        ]
      },
      {
        heading: '3. Đề nghị cấp bản sao & Liên thông thủ tục',
        fields: [
          {
            label: 'Đề nghị cấp bản sao Trích lục khai tử & Liên thông',
            sampleValue: 'Cấp 03 bản sao Trích lục khai tử · Thực hiện liên thông xóa thường trú & trợ cấp mai táng phí',
            checkboxOptions: [
              'Đề nghị cấp bản sao Trích lục khai tử (Số lượng: ...... bản)',
              'Thực hiện liên thông: Khai tử - Xóa đăng ký thường trú - Giải quyết trợ cấp mai táng phí'
            ],
            blankLines: 0,
            citizenMustFill: false
          }
        ]
      }
    ]
  },

  'srv-chung-thuc-ban-sao': {
    serviceId: 'srv-chung-thuc-ban-sao',
    formCode: 'Phiếu yêu cầu chứng thực (Nghị định 23/2015/NĐ-CP & TT 01/2020/TT-BTP)',
    officialFormRef: 'Phiếu yêu cầu CTBS',
    title: 'PHIẾU YÊU CẦU CHỨNG THỰC BẢN SAO TỪ BẢN CHÍNH',
    subtitle: 'Kính gửi: Bộ phận Tiếp nhận & Trả kết quả UBND Phường Sơn Trà (Ô số 2)',
    legalNote: 'Áp dụng theo Nghị định số 23/2015/NĐ-CP của Chính phủ và Thông tư số 01/2020/TT-BTP',
    declarationText:
      'Tôi cam đoan các bản chính giấy tờ xuất trình kèm theo phiếu này là bản thật, hợp pháp, không tẩy xóa hoặc sửa chữa sai lệch.',
    elderlyTip:
      'Với hồ sơ ít giấy tờ, Bác có thể đưa thẳng bản chính tại Ô số 2 (Đ/c Đỗ Tấn Nhật) mà không bắt buộc viết phiếu. Nếu cần chứng thực nhiều loại giấy tờ hoặc nhiều bộ cho con cháu đi nộp nhiều nơi, Bác có thể in và điền sẵn Phiếu này để cán bộ xử lý nhanh trong 10 phút.',
    spokenTip:
      'Thưa Bác, khi đi sao y công chứng giấy tờ số lượng ít tại Ô số 2, Bác chỉ cần mang bản chính và bản photo. Nếu Bác muốn chuẩn bị sẵn ở nhà danh sách giấy tờ cần chứng thực nhiều bản, Bác có thể in mẫu Phiếu yêu cầu chứng thực bản sao này để điền sẵn số lượng bản cần đóng dấu.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Người yêu cầu chứng thực (Ký, ghi rõ họ tên)',
    sampleSignerName: 'Nguyễn Văn Tâm',
    sections: [
      {
        heading: '1. Thông tin người yêu cầu chứng thực',
        fields: [
          {
            label: 'Họ và tên người yêu cầu',
            sampleValue: 'NGUYỄN VĂN TÂM',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Ghi theo Căn cước công dân của người đi chứng thực'
          },
          {
            label: 'Số CCCD / Hộ chiếu',
            sampleValue: '0480 7000 4521',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Nơi cư trú & Số điện thoại liên hệ',
            sampleValue: 'Số 32 Nguyễn Phan Vinh, P. Sơn Trà, TP. Đà Nẵng · SĐT: 0905 334 556',
            blankLines: 1,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '2. Danh mục giấy tờ bản chính đề nghị chứng thực bản sao',
        fields: [
          {
            label: 'Tình trạng bản chính xuất trình',
            sampleValue: 'Bản chính giấy tờ còn nguyên vẹn do cơ quan Việt Nam cấp',
            checkboxOptions: [
              'Bản chính giấy tờ còn nguyên vẹn do cơ quan Việt Nam cấp',
              'Bản chính giấy tờ song ngữ / do cơ quan có thẩm quyền nước ngoài cấp'
            ],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Liệt kê tên từng loại giấy tờ cần chứng thực & Số lượng bản sao mỗi loại',
            sampleValue: '1) Căn cước công dân: 03 bản sao; 2) Bằng tốt nghiệp Đại học: 02 bản sao; 3) Giấy chứng nhận QSD đất: 02 bản sao',
            blankLines: 3,
            citizenMustFill: true,
            fillHint: 'Ghi rõ tên giấy tờ và số lượng bản sao mong muốn cho từng loại'
          },
          {
            label: 'Yêu cầu hỗ trợ photocopy tại Khu Tiện ích (nếu chưa photo sẵn)',
            sampleValue: 'Đã có bản photocopy kèm theo (hoặc nhờ Khu Tiện ích hỗ trợ photo miễn phí)',
            checkboxOptions: [
              'Đã tự chuẩn bị bản photocopy kèm theo',
              'Đề nghị hỗ trợ photocopy miễn phí tại Khu Tiện ích phường'
            ],
            blankLines: 0,
            citizenMustFill: false
          }
        ]
      }
    ]
  },

  'srv-chung-thuc-chu-ky': {
    serviceId: 'srv-chung-thuc-chu-ky',
    formCode: 'Mẫu chứng thực chữ ký (Nghị định 23/2015/NĐ-CP & TT 01/2020/TT-BTP)',
    officialFormRef: 'Mẫu đề nghị CTCK',
    title: 'VĂN BẢN ĐỀ NGHỊ CHỨNG THỰC CHỮ KÝ (ỦY QUYỀN / CAM KẾT)',
    subtitle: 'Kính gửi: Ủy ban nhân dân phường Sơn Trà, thành phố Đà Nẵng (Ô số 2)',
    legalNote: 'Theo Nghị định số 23/2015/NĐ-CP và Thông tư số 01/2020/TT-BTP của Bộ Tư pháp',
    declarationText:
      'Tôi hoàn toàn tự nguyện, minh mẫn và chịu trách nhiệm trước pháp luật về toàn bộ nội dung văn bản nêu trên. (Lưu ý: KHÔNG ký tên trước ở nhà — ký trực tiếp trước mặt cán bộ Ô số 2).',
    elderlyTip:
      'LƯU Ý QUAN TRỌNG NHẤT: Bác điền thông tin ở trên bình thường, nhưng CHỖ KÝ TÊN Ở CUỐI GIẤY TUYỆT ĐỐI KHÔNG KÝ SẴN Ở NHÀ! Bác phải để trống để ký trực tiếp trước mặt cán bộ Ô số 2 (Đ/c Đỗ Tấn Nhật).',
    spokenTip:
      'Thưa Bác, khi đi chứng thực chữ ký trong sơ yếu lý lịch, giấy cam kết hoặc giấy ủy quyền nhận lương hưu, Bác điền sẵn thông tin ở trên nhưng tuyệt đối không ký tên trước ở nhà. Bác mang văn bản và Căn cước công dân đến Ô số 2 rồi ký trực tiếp trước mặt cán bộ thì dấu chứng thực mới hợp lệ ạ.',
    hasBlankPrintableForm: true,
    signatureLabel: 'ĐỂ TRỐNG — Ký trực tiếp trước mặt cán bộ Ô số 2',
    sampleSignerName: '[Để trống tại nhà — Ký tại Ô số 2]',
    sections: [
      {
        heading: '1. Thông tin người yêu cầu chứng thực chữ ký',
        fields: [
          {
            label: 'Họ, chữ đệm, tên người đề nghị chứng thực',
            sampleValue: 'TRẦN THỊ HÒA',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Ghi đúng họ tên trên Căn cước công dân'
          },
          {
            label: 'Ngày, tháng, năm sinh',
            sampleValue: '15 / 08 / 1952',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Số CCCD / Hộ chiếu (ngày cấp, nơi cấp)',
            sampleValue: 'CCCD số 0481 5200 0918, cấp ngày 02/05/2021 tại Cục CSQLHC về TTXH',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Địa chỉ thường trú / Nơi ở hiện tại',
            sampleValue: 'Tổ 05, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 1,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '2. Loại văn bản & Nội dung đề nghị chứng thực chữ ký',
        fields: [
          {
            label: 'Loại giấy tờ, văn bản cần chứng thực chữ ký',
            sampleValue: 'Giấy ủy quyền nhận lương hưu / giải quyết việc cá nhân',
            checkboxOptions: [
              'Sơ yếu lý lịch',
              'Giấy ủy quyền (nhận lương hưu / làm thủ tục)',
              'Giấy cam kết / Giấy xác nhận / Văn bản khác'
            ],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Nội dung chi tiết văn bản / Thông tin người được ủy quyền (nếu là giấy ủy quyền)',
            sampleValue: 'Tôi ủy quyền cho con gái là Nguyễn Thị Thu Hà (CCCD: 0481 8000 1122) thay mặt tôi nhận tiền lương hưu hàng tháng tại điểm chi trả phường Sơn Trà...',
            blankLines: 3,
            citizenMustFill: true,
            fillHint: 'Ghi rõ nội dung cam kết hoặc ủy quyền; tuyệt đối KHÔNG ký tên sẵn ở nhà'
          }
        ]
      }
    ]
  },

  'srv-xac-nhan-hon-nhan': {
    serviceId: 'srv-xac-nhan-hon-nhan',
    formCode: 'Mẫu TK-XNTTHN (Thông tư 04/2020/TT-BTP & 04/2024/TT-BTP)',
    officialFormRef: 'Mẫu số: TK-XNTTHN',
    title: 'TỜ KHAI CẤP GIẤY XÁC NHẬN TÌNH TRẠNG HÔN NHÂN',
    subtitle: 'Kính gửi: Ủy ban nhân dân phường Sơn Trà, thành phố Đà Nẵng',
    legalNote: 'Ban hành kèm theo Thông tư số 04/2020/TT-BTP và sửa đổi tại Thông tư số 04/2024/TT-BTP của Bộ Tư pháp',
    declarationText:
      'Tôi cam đoan những nội dung khai trên đây là đúng sự thật và chịu trách nhiệm trước pháp luật về việc sử dụng Giấy xác nhận tình trạng hôn nhân đúng mục đích đã khai.',
    elderlyTip:
      'Mục quan trọng nhất trong tờ khai này là "Mục đích sử dụng" (ví dụ: để chuyển nhượng nhà đất, vay vốn ngân hàng hoặc để đăng ký kết hôn). Quầy Hướng dẫn sẽ điền giúp Bác đúng theo mẫu quy định.',
    spokenTip:
      'Thưa Bác, trong tờ khai xin xác nhận tình trạng hôn nhân, Bác ghi đầy đủ họ tên, ngày sinh, nơi cư trú, tình trạng hôn nhân thực tế và đặc biệt phải ghi rõ mục đích sử dụng giấy này như để chuyển nhượng nhà đất, vay ngân hàng hay kết hôn.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Người yêu cầu (Ký, ghi rõ họ tên)',
    sampleSignerName: 'Đặng Văn Sơn',
    sections: [
      {
        heading: '1. Thông tin người đề nghị cấp Giấy xác nhận',
        fields: [
          {
            label: 'Họ, chữ đệm, tên',
            sampleValue: 'ĐẶNG VĂN SƠN',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Ngày, tháng, năm sinh',
            sampleValue: '12 / 04 / 1968',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Giới tính',
            sampleValue: 'Nam',
            checkboxOptions: ['Nam', 'Nữ'],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Dân tộc / Quốc tịch',
            sampleValue: 'Dân tộc: Kinh · Quốc tịch: Việt Nam',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Giấy tờ tùy thân (Số CCCD/Hộ chiếu, ngày cấp, nơi cấp)',
            sampleValue: 'CCCD số 0480 6800 4415, cấp ngày 20/07/2021 tại Cục CSQLHC về TTXH',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Nơi cư trú hiện tại (và thời gian cư trú tại phường Sơn Trà)',
            sampleValue: 'Số 18 Hoàng Sa, phường Sơn Trà, TP. Đà Nẵng (cư trú từ năm 1998 đến nay)',
            blankLines: 2,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '2. Tình trạng hôn nhân & Mục đích sử dụng',
        fields: [
          {
            label: 'Tình trạng hôn nhân trong thời gian cư trú tại phường',
            sampleValue: 'Chưa kết hôn lần nào (hoặc Đã ly hôn theo Bản án số...)',
            checkboxOptions: [
              'Chưa kết hôn lần nào',
              'Đã ly hôn (kèm Bản án / Quyết định ly hôn)',
              'Vợ / Chồng đã chết (kèm Trích lục khai tử)'
            ],
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Nếu từng ly hôn hoặc vợ/chồng đã mất cần nộp kèm bản sao bản án hoặc trích lục khai tử'
          },
          {
            label: 'Mục đích sử dụng Giấy xác nhận tình trạng hôn nhân',
            sampleValue: 'Để làm thủ tục chuyển nhượng quyền sử dụng đất (hoặc vay vốn ngân hàng / đăng ký kết hôn)',
            blankLines: 2,
            citizenMustFill: true,
            fillHint: 'Mục này bắt buộc ghi rõ đúng mục đích sử dụng'
          },
          {
            label: 'Số lượng bản đề nghị cấp',
            sampleValue: '01 bản',
            blankLines: 1,
            citizenMustFill: true
          }
        ]
      }
    ]
  },

  'srv-ton-giao-sinh-hoat': {
    serviceId: 'srv-ton-giao-sinh-hoat',
    formCode: 'Mẫu B1 / B5 (Nghị định 95/2023/NĐ-CP)',
    officialFormRef: 'Mẫu số: B1 (NĐ 95/2023)',
    title: 'ĐƠN ĐĂNG KÝ SINH HOẠT TÔN GIÁO TẬP TRUNG',
    subtitle: 'Kính gửi: Ủy ban nhân dân phường Sơn Trà, thành phố Đà Nẵng',
    legalNote: 'Ban hành kèm theo Nghị định số 95/2023/NĐ-CP quy định chi tiết Luật Tín ngưỡng, tôn giáo',
    declarationText:
      'Tôi xin cam đoan các nội dung kê khai trên đây là đúng sự thật; điểm nhóm cam kết sinh hoạt tôn giáo tập trung đúng nội dung đăng ký và tuân thủ quy định pháp luật.',
    elderlyTip:
      'Người đại diện nhóm sinh hoạt mang văn bản và giấy tờ chứng minh địa điểm hợp pháp đến Ô số 3 gặp Đ/c Trần Đặng Bích Thuận để được hướng dẫn chi tiết.',
    spokenTip:
      'Thưa Bác, đây là mẫu đơn đăng ký sinh hoạt tôn giáo tập trung theo Nghị định 95. Người đại diện điền rõ tên tôn giáo, tên điểm nhóm, thông tin người đại diện, địa điểm hợp pháp, thời gian sinh hoạt và số lượng người tham gia dự kiến rồi nộp tại Ô số 3.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Người đại diện điểm nhóm (Ký, ghi rõ họ tên)',
    sampleSignerName: 'Nguyễn Văn Tâm',
    sections: [
      {
        heading: '1. Thông tin tổ chức / điểm nhóm & Người đại diện',
        fields: [
          {
            label: 'Tên tôn giáo / Tổ chức tôn giáo',
            sampleValue: 'Giáo hội Phật giáo / Hội thánh Tin lành / Tổ chức tôn giáo hợp pháp',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Tên gọi điểm nhóm sinh hoạt tôn giáo tập trung',
            sampleValue: 'Điểm sinh hoạt tôn giáo tập trung Sơn Trà',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Họ và tên người đại diện nhóm',
            sampleValue: 'NGUYỄN VĂN TÂM',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Năm sinh & Số CCCD người đại diện',
            sampleValue: '1962 · CCCD số 0480 6200 7781',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Nơi cư trú & Số điện thoại liên hệ',
            sampleValue: 'Số 45 Ngô Quyền, phường Sơn Trà, TP. Đà Nẵng · SĐT: 0913 555 678',
            blankLines: 1,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '2. Nội dung, địa điểm & thời gian sinh hoạt dự kiến',
        fields: [
          {
            label: 'Địa điểm hợp pháp dự kiến tổ chức sinh hoạt',
            sampleValue: 'Số 45 đường Ngô Quyền, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 2,
            citizenMustFill: true,
            fillHint: 'Kèm giấy tờ chứng minh quyền sử dụng địa điểm hợp pháp'
          },
          {
            label: 'Thời gian sinh hoạt dự kiến (ngày, giờ trong tuần)',
            sampleValue: 'Sáng Chủ nhật hàng tuần (từ 08 giờ 00 đến 10 giờ 00)',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Số lượng người tham gia dự kiến & Nội dung sinh hoạt chủ yếu',
            sampleValue: 'Khoảng 25 người · Sinh hoạt lễ nghi tôn giáo thuần túy theo hiến chương',
            blankLines: 2,
            citizenMustFill: true
          }
        ]
      }
    ]
  },

  'srv-ho-kinh-doanh-moi': {
    serviceId: 'srv-ho-kinh-doanh-moi',
    formCode: 'Mẫu Phụ lục III-1 (Thông tư 02/2023/TT-BKHĐT)',
    officialFormRef: 'Phụ lục III-1 (TT 02/2023)',
    title: 'GIẤY ĐỀ NGHỊ ĐĂNG KÝ HỘ KINH DOANH',
    subtitle: 'Kính gửi: Cơ quan đăng ký kinh doanh / Bộ phận Một cửa UBND Phường Sơn Trà',
    legalNote: 'Ban hành kèm theo Thông tư số 02/2023/TT-BKHĐT của Bộ Kế hoạch và Đầu tư',
    declarationText:
      'Tôi cam kết không thuộc trường hợp bị cấm thành lập hộ kinh doanh theo quy định của pháp luật và hoàn toàn chịu trách nhiệm trước pháp luật về tính hợp pháp, chính xác của nội dung Giấy đề nghị này.',
    elderlyTip:
      'Bác không cần nhớ mã ngành kinh doanh phức tạp. Bác chỉ cần ghi dự định mở quán gì (ví dụ: bán tạp hóa, quán ăn sáng, tiệm sửa xe), Đ/c Lê Thị Hồng Hạnh tại Ô số 4 sẽ tra mã ngành cấp 4 và nhập máy giúp Bác.',
    spokenTip:
      'Thưa Bác, Giấy đề nghị đăng ký hộ kinh doanh theo Thông tư 02 gồm phần thông tin chủ hộ, tên hộ kinh doanh dự kiến, địa chỉ cửa hàng, ngành nghề kinh doanh, số vốn và số lao động. Đồng chí Lê Thị Hồng Hạnh ở Ô số 4 sẽ hỗ trợ tra mã ngành chuẩn giúp Bác.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Chủ hộ kinh doanh (Ký, ghi rõ họ tên)',
    sampleSignerName: 'Lê Văn Phước',
    sections: [
      {
        heading: '1. Thông tin chủ hộ kinh doanh / người đại diện hộ gia đình',
        fields: [
          {
            label: 'Họ và tên chủ hộ kinh doanh',
            sampleValue: 'LÊ VĂN PHƯỚC',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Giới tính',
            sampleValue: 'Nam',
            checkboxOptions: ['Nam', 'Nữ'],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Ngày, tháng, năm sinh',
            sampleValue: '05 / 03 / 1972',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Dân tộc / Quốc tịch',
            sampleValue: 'Dân tộc: Kinh · Quốc tịch: Việt Nam',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Số CCCD / Định danh cá nhân (ngày cấp, nơi cấp)',
            sampleValue: 'CCCD số 0480 7200 6621, cấp ngày 11/09/2021 tại Cục CSQLHC về TTXH',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Địa chỉ thường trú & Chỗ ở hiện tại',
            sampleValue: 'Số 102 Nguyễn Phan Vinh, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Số điện thoại liên hệ & Email (nếu có)',
            sampleValue: '0905 123 456',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Dùng để nhận tin nhắn thông báo kết quả và mã số thuế hộ kinh doanh'
          }
        ]
      },
      {
        heading: '2. Thông tin hộ kinh doanh dự kiến thành lập',
        fields: [
          {
            label: 'Tên hộ kinh doanh',
            sampleValue: 'HỘ KINH DOANH QUÁN ĂN GIA ĐÌNH PHƯỚC THỊNH',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Không đặt trùng tên hộ kinh doanh đã đăng ký trước trong địa bàn'
          },
          {
            label: 'Địa chỉ trụ sở / địa điểm kinh doanh',
            sampleValue: 'Số 102 Nguyễn Phan Vinh, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Ngành, nghề kinh doanh chính (mô tả ngành nghề, cán bộ hỗ trợ áp mã)',
            sampleValue: 'Dịch vụ ăn uống bình dân, giải khát (Đ/c Hạnh hỗ trợ ghi mã ngành 5610)',
            blankLines: 2,
            citizenMustFill: true,
            fillHint: 'Chỉ cần mô tả việc buôn bán bằng lời thường, cán bộ Ô số 4 sẽ áp đúng mã ngành'
          },
          {
            label: 'Vốn kinh doanh dự kiến (bằng số và bằng chữ)',
            sampleValue: '50.000.000 đồng (Năm mươi triệu đồng)',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Tổng số lao động dự kiến',
            sampleValue: '03 người',
            blankLines: 1,
            citizenMustFill: true
          }
        ]
      }
    ]
  },

  'srv-an-toan-thuc-pham': {
    serviceId: 'srv-an-toan-thuc-pham',
    formCode: 'Mẫu số 01 (Nghị định 155/2018/NĐ-CP)',
    officialFormRef: 'Mẫu số: 01 (NĐ 155/2018)',
    title: 'ĐƠN ĐỀ NGHỊ CẤP GIẤY CHỨNG NHẬN CƠ SỞ ĐỦ ĐIỀU KIỆN AN TOÀN THỰC PHẨM',
    subtitle: 'Kính gửi: Bộ phận Tiếp nhận & Trả kết quả UBND Phường Sơn Trà (Ô số 4)',
    legalNote: 'Ban hành kèm theo Nghị định số 155/2018/NĐ-CP của Chính phủ và Luật An toàn thực phẩm',
    declarationText:
      'Cơ sở chúng tôi cam kết bảo đảm đầy đủ các điều kiện về an toàn thực phẩm theo quy định của pháp luật và hoàn toàn chịu trách nhiệm trước pháp luật về cam kết này.',
    elderlyTip:
      'Quán ăn, quán giải khát phải có Giấy phép Hộ kinh doanh trước khi làm đơn này. Đ/c Lê Thị Hồng Hạnh (Ô số 4) sẽ phát kèm mẫu Bản thuyết minh cơ sở vật chất bếp ăn.',
    spokenTip:
      'Thưa Bác, đơn xin cấp giấy chứng nhận an toàn thực phẩm theo Nghị định 155 cần ghi tên cơ sở, số giấy đăng ký hộ kinh doanh, địa chỉ quán, thông tin chủ cơ sở, loại hình ăn uống và số người trực tiếp chế biến.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Chủ cơ sở kinh doanh (Ký, ghi rõ họ tên)',
    sampleSignerName: 'Nguyễn Thị Kim Liên',
    sections: [
      {
        heading: '1. Thông tin cơ sở kinh doanh dịch vụ ăn uống',
        fields: [
          {
            label: 'Tên cơ sở kinh doanh',
            sampleValue: 'HỘ KINH DOANH QUÁN CƠM SƠN TRÀ',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Số Giấy chứng nhận ĐK Hộ kinh doanh / DN, ngày cấp, cơ quan cấp',
            sampleValue: 'Số 32E8001234, cấp ngày 15/02/2025 tại UBND phường Sơn Trà',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Địa chỉ cơ sở kinh doanh',
            sampleValue: 'Số 56 Nguyễn Phan Vinh, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Họ và tên chủ cơ sở & Số CCCD & Số điện thoại',
            sampleValue: 'Nguyễn Thị Kim Liên · CCCD: 0481 7500 3389 · SĐT: 0905 667 889',
            blankLines: 2,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '2. Loại hình & Quy mô chế biến phục vụ',
        fields: [
          {
            label: 'Loại hình kinh doanh / Sản phẩm thực phẩm chế biến, phục vụ',
            sampleValue: 'Quán ăn uống phục vụ tại chỗ (Cơm bình dân, đồ uống giải khát)',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Số lượng người trực tiếp chế biến, phục vụ (đã khám sức khỏe & tập huấn ATTP)',
            sampleValue: '03 người (có Giấy xác nhận kiến thức ATTP & Giấy khám sức khỏe định kỳ)',
            blankLines: 1,
            citizenMustFill: true
          }
        ]
      }
    ]
  },

  'srv-tro-cap-nguoi-cao-tuoi': {
    serviceId: 'srv-tro-cap-nguoi-cao-tuoi',
    formCode: 'Mẫu số 01 (Nghị định 20/2021/NĐ-CP & Nghị định 176/2025/NĐ-CP)',
    officialFormRef: 'Mẫu số: 01 (NĐ 176/2025)',
    title: 'TỜ KHAI ĐỀ NGHỊ HƯỞNG TRỢ CẤP HƯU TRÍ XÃ HỘI / TRỢ CẤP XÃ HỘI NGƯỜI CAO TUỔI',
    subtitle: 'Kính gửi: Chủ tịch Ủy ban nhân dân phường Sơn Trà, thành phố Đà Nẵng',
    legalNote: 'Theo Nghị định 20/2021/NĐ-CP và Nghị định 176/2025/NĐ-CP của Chính phủ về trợ cấp hưu trí xã hội',
    declarationText:
      'Tôi xin cam đoan những lời khai trên đây là hoàn toàn đúng sự thật; tôi hiện không hưởng lương hưu hoặc trợ cấp bảo hiểm xã hội hàng tháng và xin chịu trách nhiệm trước pháp luật.',
    elderlyTip:
      'Bác chỉ cần mang Căn cước công dân đến Ô số 5 gặp Đ/c Hà Vương. Nếu Bác muốn nhận tiền hàng tháng qua tài khoản ngân hàng của mình (hoặc qua người thân nhận thay), Bác mang thêm số tài khoản hoặc sổ hộ nghèo (nếu từ đủ 70 đến dưới 75 tuổi). Cán bộ sẽ viết hộ Bác từ đầu đến cuối!',
    spokenTip:
      'Thưa Bác, tờ khai hưởng trợ cấp người cao tuổi gồm thông tin cá nhân trên căn cước công dân, chọn diện hưởng từ đủ 75 tuổi hoặc 70 đến dưới 75 tuổi hộ nghèo, và chọn nhận tiền qua bưu điện hay tài khoản ngân hàng. Nếu Bác mỏi tay hoặc mắt yếu, đồng chí Hà Vương tại Ô số 5 sẽ ghi giúp Bác toàn bộ.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Người kê khai / Người đại diện (Ký hoặc điểm chỉ)',
    sampleSignerName: 'Nguyễn Thị Bảy',
    sections: [
      {
        heading: '1. Thông tin của Người cao tuổi đề nghị hưởng trợ cấp',
        fields: [
          {
            label: 'Họ, chữ đệm, tên Người cao tuổi',
            sampleValue: 'NGUYỄN THỊ BẢY',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'Ghi đúng theo thẻ Căn cước công dân'
          },
          {
            label: 'Ngày, tháng, năm sinh',
            sampleValue: '02 / 06 / 1950',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Giới tính',
            sampleValue: 'Nữ',
            checkboxOptions: ['Nam', 'Nữ'],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Số Căn cước công dân / Định danh cá nhân',
            sampleValue: '0481 5000 0412',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Nơi cư trú hiện tại & Số điện thoại liên hệ',
            sampleValue: 'Tổ 21, phường Sơn Trà, thành phố Đà Nẵng · SĐT: 0905 881 234',
            blankLines: 2,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '2. Điều kiện hưởng & Hình thức nhận tiền trợ cấp hàng tháng',
        fields: [
          {
            label: 'Thuộc diện đối tượng đề nghị hưởng trợ cấp',
            sampleValue: 'Từ đủ 75 tuổi trở lên không hưởng lương hưu hoặc trợ cấp BHXH hàng tháng',
            checkboxOptions: [
              'Từ đủ 75 tuổi trở lên không hưởng lương hưu / trợ cấp BHXH hàng tháng',
              'Từ đủ 70 đến dưới 75 tuổi thuộc hộ nghèo / hộ cận nghèo không hưởng lương hưu'
            ],
            blankLines: 0,
            citizenMustFill: true,
            fillHint: 'Cán bộ kiểm tra đối chiếu dữ liệu bảo hiểm và hộ tịch'
          },
          {
            label: 'Họ tên & SĐT người đại diện nhận thay / liên hệ hộ gia đình (nếu có)',
            sampleValue: 'Trần Văn Hòa (Con trai) · SĐT: 0914 556 778',
            blankLines: 1,
            citizenMustFill: false
          },
          {
            label: 'Hình thức nhận tiền trợ cấp hàng tháng mong muốn',
            sampleValue: 'Nhận qua tài khoản ngân hàng (hoặc nhận tiền mặt tại Bưu điện phường)',
            checkboxOptions: [
              'Nhận tiền mặt trực tiếp tại điểm chi trả Bưu điện phường Sơn Trà',
              'Nhận chuyển khoản qua tài khoản ngân hàng (ghi rõ bên dưới)'
            ],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Số tài khoản ngân hàng & Tên ngân hàng (nếu chọn chuyển khoản)',
            sampleValue: 'Số TK: 102003456789 · Ngân hàng VietinBank chi nhánh Đà Nẵng',
            blankLines: 1,
            citizenMustFill: false,
            fillHint: 'Chỉ ghi nếu chọn nhận trợ cấp qua tài khoản ngân hàng'
          }
        ]
      }
    ]
  },

  'srv-huu-tri': {
    serviceId: 'srv-huu-tri',
    formCode: 'Tờ khai Hưu trí (Luật BHXH 2024 & Nghị định 176/2025/NĐ-CP)',
    officialFormRef: 'Mẫu đề nghị Hưu trí',
    title: 'TỜ KHAI ĐỀ NGHỊ GIẢI QUYẾT CHẾ ĐỘ HƯU TRÍ / CHUYỂN NƠI HƯỞNG',
    subtitle: 'Kính gửi: Cơ quan Bảo hiểm xã hội & Bộ phận Một cửa UBND Phường Sơn Trà',
    legalNote: 'Theo Luật Bảo hiểm xã hội năm 2024 và Nghị định 176/2025/NĐ-CP',
    declarationText:
      'Tôi cam đoan thông tin kê khai trên đây là đúng sự thật và đồng ý để cơ quan Bảo hiểm xã hội, Bộ phận Một cửa đối chiếu dữ liệu bảo hiểm theo quy định.',
    elderlyTip:
      'Thủ tục Hưu trí hiện được hỗ trợ nộp trực tuyến trên Cổng DVC Quốc gia. Bác mang CCCD, điện thoại có VNeID và sổ BHXH/Quyết định nghỉ hưu đến Ô số 5 (Đ/c Hà Vương) để cán bộ hỗ trợ kê khai trực tuyến giúp Bác.',
    spokenTip:
      'Thưa Bác, với nhóm thủ tục Hưu trí, Bác điền họ tên, số căn cước, mã số bảo hiểm xã hội, chọn nội dung giải quyết chế độ hưu trí hay chuyển nơi nhận lương hưu, cùng số tài khoản ngân hàng rồi mang đến Ô số 5 gặp đồng chí Hà Vương để nộp trực tuyến nhanh chóng.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Người đề nghị hưởng chế độ (Ký, ghi rõ họ tên)',
    sampleSignerName: 'Hồ Văn Thành',
    sections: [
      {
        heading: '1. Thông tin cá nhân người đề nghị giải quyết chế độ hưu trí',
        fields: [
          {
            label: 'Họ, chữ đệm, tên',
            sampleValue: 'HỒ VĂN THÀNH',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Ngày, tháng, năm sinh',
            sampleValue: '15 / 07 / 1964',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Số CCCD / Định danh cá nhân',
            sampleValue: '0480 6400 8821',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Mã số Bảo hiểm xã hội (10 số trên sổ BHXH / VssID nếu có)',
            sampleValue: '4820123456',
            blankLines: 1,
            citizenMustFill: false
          },
          {
            label: 'Nơi cư trú hiện tại & Số điện thoại liên hệ',
            sampleValue: 'Tổ 09, phường Sơn Trà, thành phố Đà Nẵng · SĐT: 0905 778 990',
            blankLines: 2,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '2. Nội dung đề nghị & Hình thức nhận lương hưu',
        fields: [
          {
            label: 'Nội dung đề nghị giải quyết',
            sampleValue: 'Giải quyết hưởng lương hưu hàng tháng / Chuyển nơi nhận lương hưu về phường Sơn Trà',
            checkboxOptions: [
              'Giải quyết hưởng lương hưu hàng tháng (kèm cấp thẻ BHYT)',
              'Chuyển nơi nhận lương hưu / trợ cấp về phường Sơn Trà',
              'Đề nghị hưởng chế độ liên quan khác theo Luật BHXH 2024'
            ],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Hình thức nhận lương hưu hàng tháng',
            sampleValue: 'Qua tài khoản ngân hàng cá nhân',
            checkboxOptions: [
              'Nhận qua tài khoản ngân hàng cá nhân (khuyến khích)',
              'Nhận trực tiếp bằng tiền mặt tại điểm chi trả'
            ],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Số tài khoản ngân hàng & Tên ngân hàng (Chi nhánh)',
            sampleValue: 'STK: 102003456789 · Ngân hàng VietinBank chi nhánh Đà Nẵng',
            blankLines: 1,
            citizenMustFill: true
          }
        ]
      }
    ]
  },

  'srv-tro-cap-khuyet-tat': {
    serviceId: 'srv-tro-cap-khuyet-tat',
    formCode: 'Mẫu số 01 (Thông tư 01/2019/TT-BLĐTBXH)',
    officialFormRef: 'Mẫu số: 01 (TT 01/2019)',
    title: 'ĐƠN ĐỀ NGHỊ XÁC ĐỊNH, XÁC ĐỊNH LẠI MỨC ĐỘ KHUYẾT TẬT',
    subtitle: 'Kính gửi: Hội đồng xác định mức độ khuyết tật Phường Sơn Trà',
    legalNote: 'Ban hành kèm theo Thông tư số 01/2019/TT-BLĐTBXH của Bộ Lao động - Thương binh và Xã hội',
    declarationText:
      'Tôi cam đoan những nội dung kê khai trên đây là đúng sự thật và xin chịu trách nhiệm trước pháp luật.',
    elderlyTip:
      'Nếu người khuyết tật không thể tự viết hoặc không đi lại được, người thân trong gia đình hoặc người giám hộ ký thay và mang giấy ra viện/bệnh án đến Ô số 5 gặp Đ/c Hà Vương.',
    spokenTip:
      'Thưa Bác, mẫu đơn xác định mức độ khuyết tật gồm thông tin cá nhân của người khuyết tật, lựa chọn xác định lần đầu hay xác định lại, mô tả dạng khuyết tật kèm bệnh án và tên người đại diện chăm sóc nếu có. Gia đình nộp tại Ô số 5 gặp đồng chí Hà Vương.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Người làm đơn / Người đại diện hợp pháp (Ký, ghi rõ họ tên)',
    sampleSignerName: 'Lê Thị Hoa (đại diện cho Lê Văn Bình)',
    sections: [
      {
        heading: '1. Thông tin người khuyết tật',
        fields: [
          {
            label: 'Họ, chữ đệm, tên người khuyết tật',
            sampleValue: 'LÊ VĂN BÌNH',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Ngày, tháng, năm sinh',
            sampleValue: '14 / 08 / 1958',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Giới tính',
            sampleValue: 'Nam',
            checkboxOptions: ['Nam', 'Nữ'],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Số CCCD / Định danh cá nhân',
            sampleValue: '0480 5800 9123',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Nơi cư trú hiện tại',
            sampleValue: 'Tổ 16, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 1,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '2. Nội dung đề nghị & Người đại diện chăm sóc',
        fields: [
          {
            label: 'Nội dung đề nghị Hội đồng xem xét',
            sampleValue: 'Xác định mức độ khuyết tật lần đầu và cấp Giấy xác nhận khuyết tật',
            checkboxOptions: [
              'Xác định mức độ khuyết tật lần đầu',
              'Xác định lại mức độ khuyết tật',
              'Cấp đổi / Cấp lại Giấy xác nhận khuyết tật'
            ],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Tình trạng bệnh lý / Dạng khuyết tật hiện nay (kèm hồ sơ y tế nếu có)',
            sampleValue: 'Khuyết tật vận động yếu nửa người sau tai biến (kèm Giấy ra viện Bệnh viện Đà Nẵng)',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Họ tên người đại diện hợp pháp / người trực tiếp chăm sóc, quan hệ & SĐT',
            sampleValue: 'Lê Thị Hoa (Con gái) · CCCD: 0481 8400 2299 · SĐT: 0914 222 333',
            blankLines: 2,
            citizenMustFill: false
          }
        ]
      }
    ]
  },

  'srv-mien-giam-hoc-phi': {
    serviceId: 'srv-mien-giam-hoc-phi',
    formCode: 'Mẫu Phụ lục IV / V (Nghị định 81/2021/NĐ-CP)',
    officialFormRef: 'Phụ lục IV/V (NĐ 81/2021)',
    title: 'ĐƠN ĐỀ NGHỊ MIỄN, GIẢM HỌC PHÍ VÀ HỖ TRỢ CHI PHÍ HỌC TẬP',
    subtitle: 'Kính gửi: Ban Giám hiệu Nhà trường & UBND Phường Sơn Trà (Xác nhận đối tượng)',
    legalNote: 'Ban hành kèm theo Nghị định số 81/2021/NĐ-CP của Chính phủ',
    declarationText:
      'Tôi xin cam đoan những lời khai trên đây là đúng sự thật. Nếu sai tôi xin chịu hoàn toàn trách nhiệm trước pháp luật và bồi hoàn kinh phí theo quy định.',
    elderlyTip:
      'Đơn này có thể in từ đây hoặc dùng mẫu nhà trường phát, sau đó phụ huynh hoặc ông bà mang kèm Sổ hộ nghèo/giấy xác nhận chính sách đến Ô số 5 để UBND phường ký xác nhận và đóng dấu ngay trong ngày.',
    spokenTip:
      'Thưa Bác, đơn xin miễn giảm học phí ghi rõ họ tên phụ huynh, họ tên cháu học sinh, lớp và tên trường đang học, chọn đối tượng ưu tiên rồi mang kèm giấy xác nhận hộ nghèo hoặc chính sách ra Ô số 5 để phường ký đóng dấu trong ngày.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Cha/Mẹ/Người giám hộ học sinh (Ký, ghi rõ họ tên)',
    sampleSignerName: 'Nguyễn Thị Lan',
    sections: [
      {
        heading: '1. Thông tin Cha/Mẹ hoặc Người giám hộ làm đơn',
        fields: [
          {
            label: 'Họ, chữ đệm, tên Phụ huynh / Người giám hộ',
            sampleValue: 'NGUYỄN THỊ LAN',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Số CCCD & Số điện thoại liên hệ',
            sampleValue: 'CCCD số 0481 8200 1122 · SĐT: 0905 445 667',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Nơi cư trú hiện tại',
            sampleValue: 'Tổ 19, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 1,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '2. Thông tin Học sinh / Sinh viên & Đối tượng chính sách',
        fields: [
          {
            label: 'Họ, chữ đệm, tên Học sinh / Sinh viên',
            sampleValue: 'TRẦN MINH QUÂN',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Ngày, tháng, năm sinh học sinh',
            sampleValue: '10 / 09 / 2013',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Lớp, Trường đang theo học (Năm học 20... - 20...)',
            sampleValue: 'Lớp 7/2 · Trường THCS Nguyễn Chí Thanh · Năm học 2026 - 2027',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Thuộc đối tượng hưởng chính sách theo quy định',
            sampleValue: 'Hộ nghèo / Hộ cận nghèo (Giấy chứng nhận số 42/GCN-ST)',
            checkboxOptions: [
              'Con hộ nghèo / hộ cận nghèo theo chuẩn quy định',
              'Con thương binh, bệnh binh, người có công với cách mạng',
              'Học sinh khuyết tật / mồ côi / đối tượng bảo trợ xã hội'
            ],
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Nội dung đề nghị giải quyết',
            sampleValue: 'Miễn học phí và hỗ trợ chi phí học tập',
            checkboxOptions: [
              'Miễn học phí',
              'Giảm 50% hoặc 70% học phí',
              'Hỗ trợ chi phí học tập hàng tháng'
            ],
            blankLines: 0,
            citizenMustFill: true
          }
        ]
      }
    ]
  },

  'srv-ban-le-thuoc-la-ruou': {
    serviceId: 'srv-ban-le-thuoc-la-ruou',
    formCode: 'Mẫu Phụ lục (Nghị định 67/2013/NĐ-CP & 105/2017/NĐ-CP)',
    officialFormRef: 'Phụ lục NĐ 67/105',
    title: 'ĐƠN ĐỀ NGHỊ CẤP GIẤY PHÉP BÁN LẺ SẢN PHẨM THUỐC LÁ / RƯỢU',
    subtitle: 'Kính gửi: Bộ phận Tiếp nhận & Trả kết quả UBND Phường Sơn Trà (Ô số 6)',
    legalNote: 'Ban hành theo Nghị định số 67/2013/NĐ-CP và Nghị định số 105/2017/NĐ-CP của Chính phủ',
    declarationText:
      'Chúng tôi cam kết kinh doanh đúng địa điểm được cấp phép, chỉ bán hàng hóa có nguồn gốc hợp pháp và chấp hành nghiêm các quy định của pháp luật về phòng, chống tác hại của thuốc lá, rượu bia.',
    elderlyTip:
      'Chủ cửa hàng cần có Giấy phép Hộ kinh doanh trước và hợp đồng nguyên tắc với nhà phân phối hợp pháp. Đ/c Phạm Thị Thái Nguyên tại Ô số 6 sẽ rà soát đầy đủ hồ sơ giúp Bác.',
    spokenTip:
      'Thưa Bác, trong đơn xin cấp phép bán lẻ thuốc lá hoặc rượu, Bác ghi rõ tên hộ kinh doanh, số giấy phép kinh doanh, địa chỉ cửa hàng, chọn loại giấy phép thuốc lá hay rượu và tên công ty phân phối cung cấp hàng, rồi nộp tại Ô số 6.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Chủ hộ kinh doanh / Người đại diện (Ký, ghi rõ họ tên)',
    sampleSignerName: 'Trần Minh Tâm',
    sections: [
      {
        heading: '1. Thông tin thương nhân / hộ kinh doanh đề nghị cấp phép',
        fields: [
          {
            label: 'Tên Hộ kinh doanh / Doanh nghiệp',
            sampleValue: 'HỘ KINH DOANH TẠP HÓA MINH TÂM',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Số Giấy chứng nhận ĐK Hộ kinh doanh, ngày cấp, cơ quan cấp',
            sampleValue: 'Số 32E8005678, cấp ngày 10/01/2025 tại UBND phường Sơn Trà',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Địa chỉ trụ sở & Địa điểm cửa hàng bán lẻ',
            sampleValue: 'Số 78 đường Ngô Quyền, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 2,
            citizenMustFill: true
          },
          {
            label: 'Họ tên chủ hộ / người đại diện pháp luật, Số CCCD & Số điện thoại',
            sampleValue: 'Trần Minh Tâm · CCCD: 0480 7400 2219 · SĐT: 0905 998 112',
            blankLines: 2,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '2. Loại giấy phép đề nghị cấp & Nhà cung cấp hàng',
        fields: [
          {
            label: 'Loại giấy phép đề nghị cấp',
            sampleValue: 'Giấy phép bán lẻ sản phẩm thuốc lá',
            checkboxOptions: [
              'Cấp mới Giấy phép bán lẻ sản phẩm thuốc lá',
              'Cấp mới Giấy phép bán lẻ rượu',
              'Cấp lại / Sửa đổi, bổ sung Giấy phép'
            ],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Tên Thương nhân phân phối / bán buôn cung cấp hàng (kèm văn bản giới thiệu/HĐ)',
            sampleValue: 'Công ty TNHH Thương mại & Phân phối Đà Nẵng (theo Hợp đồng nguyên tắc số 18/2026)',
            blankLines: 2,
            citizenMustFill: true
          }
        ]
      }
    ]
  },

  'srv-ho-tro-vneid-dvc': {
    serviceId: 'srv-ho-tro-vneid-dvc',
    formCode: 'Phiếu đề nghị hỗ trợ Đề án 06/CP (UBND Phường Sơn Trà)',
    officialFormRef: 'Phiếu hỗ trợ VNeID - DVC',
    title: 'PHIẾU ĐỀ NGHỊ HỖ TRỢ CÀI ĐẶT VNEID MỨC 2 & NỘP DVC TRỰC TUYẾN',
    subtitle: 'Kính gửi: Tổ hỗ trợ Chuyển đổi số — Ô số 6 (Đ/c Nguyên) & Quầy Hướng dẫn (Đ/c Đại)',
    legalNote: 'Triển khai Đề án 06/CP của Chính phủ về phát triển ứng dụng dữ liệu dân cư, định danh điện tử',
    declarationText:
      'Tôi xác nhận thẻ CCCD và số điện thoại nêu trên là chính chủ và đề nghị cán bộ Một cửa hỗ trợ thao tác cài đặt, nộp hồ sơ trực tuyến hoàn toàn miễn phí.',
    elderlyTip:
      'Bác KHÔNG BẮT BUỘC viết giấy khi tới quầy — chỉ cần mang CCCD gắn chip bản chính và điện thoại có SIM chính chủ. Tuy nhiên, Bác vẫn có thể in sẵn Phiếu đề nghị này để ghi trước số điện thoại, nội dung cần hỗ trợ cho cán bộ Ô số 6 hoặc Quầy Hướng dẫn xử lý nhanh hơn!',
    spokenTip:
      'Thưa Bác, khi đi nhờ cài đặt VNeID hoặc nộp hồ sơ trực tuyến tại Ô số 6 hoặc Quầy Hướng dẫn, Bác chỉ cần mang thẻ CCCD gắn chip và điện thoại có SIM chính chủ. Nếu muốn chuẩn bị sẵn ở nhà, Bác có thể in Phiếu đề nghị này để đánh dấu nội dung cần cán bộ hỗ trợ giúp mình.',
    hasBlankPrintableForm: true,
    signatureLabel: 'Công dân đề nghị hỗ trợ (Ký, ghi rõ họ tên)',
    sampleSignerName: 'Võ Thị Hoa',
    sections: [
      {
        heading: '1. Thông tin công dân & Thiết bị đăng ký hỗ trợ',
        fields: [
          {
            label: 'Họ và tên công dân',
            sampleValue: 'VÕ THỊ HOA',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Số thẻ Căn cước công dân gắn chip (12 chữ số)',
            sampleValue: '0481 5600 1234',
            blankLines: 1,
            citizenMustFill: true
          },
          {
            label: 'Số điện thoại chính chủ đang sử dụng (để nhận mã OTP)',
            sampleValue: '0905 223 445',
            blankLines: 1,
            citizenMustFill: true,
            fillHint: 'SIM phải đứng tên chính chủ theo CCCD để kích hoạt VNeID'
          },
          {
            label: 'Nơi cư trú hiện tại',
            sampleValue: 'Tổ 15, phường Sơn Trà, thành phố Đà Nẵng',
            blankLines: 1,
            citizenMustFill: true
          }
        ]
      },
      {
        heading: '2. Nội dung đề nghị cán bộ hỗ trợ miễn phí tại quầy',
        fields: [
          {
            label: 'Chọn nội dung cần hỗ trợ',
            sampleValue: 'Cài đặt VNeID mức 2 & Hỗ trợ nộp hồ sơ trực tuyến trên Cổng DVC Quốc gia',
            checkboxOptions: [
              'Cài đặt & kích hoạt tài khoản định danh điện tử VNeID mức 2',
              'Đăng nhập & nộp hồ sơ trực tuyến trên Cổng DVC Quốc gia',
              'Tích hợp thẻ BHYT / Giấy phép lái xe / Giấy tờ người thân vào VNeID'
            ],
            blankLines: 0,
            citizenMustFill: true
          },
          {
            label: 'Tên thủ tục cần nộp trực tuyến (nếu có)',
            sampleValue: 'Giải quyết chế độ hưu trí / Cấp giấy xác nhận tình trạng hôn nhân',
            blankLines: 2,
            citizenMustFill: false
          }
        ]
      }
    ]
  }
};
