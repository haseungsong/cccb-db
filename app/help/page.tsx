import Link from "next/link";

const sections: { title: string; items: string[] }[] = [
  {
    title: "처음 시작하기",
    items: [
      "로그인은 @kccbrazil.com.br 이메일만 됩니다. 처음이면 회원가입 탭에서 가입하세요.",
      "한 번 로그인하면 자동 로그인이 유지됩니다. 휴대폰에서는 브라우저 메뉴의 '홈 화면에 추가'로 앱처럼 설치할 수 있어요.",
      "왼쪽 메뉴(PC) 또는 아래 탭(휴대폰)이 기본 동선입니다: 홈 · 연락처 · 명함 등록 · 행사.",
    ],
  },
  {
    title: "명함 등록 (OCR)",
    items: [
      "명함 등록을 누르고 카메라로 찍으세요. 앞뒤면이 있으면 앞면, 뒷면 순서로 두 장 찍으면 한 명으로 합쳐집니다. 한 장만 있어도 됩니다.",
      "여러 명이면 앞뒤, 앞뒤 순서로 계속 찍으세요. 앞뒤가 없는 명함만 모았으면 '앞뒤면 합치기' 체크를 끄세요.",
      "포르투갈어·영어·한글 명함 모두 읽습니다. 이름·기관·부서·직책·이메일·전화·SNS·주소가 자동으로 채워져요.",
      "분석 후 검수 화면에서 틀린 칸만 고치고 저장하세요. 이미 있는 사람이면 새로 만들지 않고 기존 연락처에 합쳐집니다.",
      "등록한 사람이 자동으로 담당자가 됩니다. 흐릿하다는 경고가 뜨면 빛 반사를 피하고 명함을 화면에 꽉 차게 다시 찍으세요.",
    ],
  },
  {
    title: "연락처 찾기·관리",
    items: [
      "연락처 화면 위 검색창에 이름·기관·이메일을 치면 바로 찾습니다. 악센트 없이 쳐도 됩니다.",
      "빠른 버튼으로 인플루언서·언론·사진 있음·전화 있음·담당자 없음 등을 골라 볼 수 있어요. 한 페이지에 100명씩 나옵니다.",
      "카드 오른쪽 위 체크박스로 여러 명을 선택하면 아래에 선택 바가 떠서 이메일 복사, 담당자 일괄 지정을 할 수 있어요.",
      "사람을 누르면 상세 화면이 열립니다. 사진 클릭하면 확대, 이메일·전화 복사, WhatsApp·메일 바로 보내기, 휴대폰에 저장(vCard)이 됩니다.",
    ],
  },
  {
    title: "관계 히스토리 (가장 중요)",
    items: [
      "상세 화면의 관계 히스토리에 행사 후 한 줄 코멘트와 별점을 남기세요. 누가, 어느 팀이, 언제 남겼는지 기록됩니다.",
      "예: '한식 행사에 가족과 참석, 김치에 관심 많음, 다음에 쿠킹 클래스 초청'처럼 다음 담당자가 쓸 수 있게 적어주세요.",
      "코멘트·별점·행사 참석이 쌓이면 관계 점수와 핵심 인사 추천에 반영됩니다.",
      "다음 액션 칸이 지금 할 일을 알려줍니다. 오래 연락 없는 핵심 인사는 홈에서 따로 보여줘요.",
    ],
  },
  {
    title: "행사·초청·참석 체크",
    items: [
      "행사 화면에서 행사별 초청 명단을 보고, 현장에서는 휴대폰으로 참석/불참/예정 버튼을 눌러 체크하세요.",
      "상세 화면 행사 이력에서도 같은 체크가 됩니다. 참석 기록은 관계 점수에 반영돼요.",
      "'후속 연락 일정 만들기'를 누르면 참석자 전원에게 1일 뒤 감사 인사, 7일 뒤 자료 공유, 30일 뒤 협업 제안 일정이 생깁니다.",
    ],
  },
  {
    title: "담당자별 관리",
    items: [
      "왼쪽 메뉴 담당자별 관리에서 내 이름을 누르면 내가 맡은 사람들만 보입니다.",
      "+ 담당자 추가를 누르면 담당자 관리 화면이 열립니다. 이름·이메일 추가, 이름 변경, 삭제가 됩니다. 삭제하면 그 담당자 연락처는 담당 미지정으로 돌아가요.",
      "새 직원이 문화원 이메일로 가입·로그인하면 담당자 목록에 자동으로 추가됩니다.",
      "담당 미지정을 누르면 아직 담당이 없는 사람들이 모이고, 선택해서 한 번에 나눠 지정할 수 있어요.",
    ],
  },
  {
    title: "사진·약력·팔로워",
    items: [
      "사진과 약력(현재 직책, 요약, 최근 기사·활동, 협업 포인트, 출처)은 매주 자동으로 채워지고 갱신됩니다. 직원들이 따로 찾을 필요 없어요.",
      "인스타 주소가 있는 사람은 상세 화면에서 프로필 사진 가져오기를 눌러볼 수도 있습니다.",
      "인플루언서는 팔로워 수가 카드에 표시되고 팔로워 순으로 정렬됩니다.",
    ],
  },
  {
    title: "중복·정리·발송",
    items: [
      "관리 메뉴의 검수·중복에서 중복 후보를 확인하고 자동 정리할 수 있어요. 합칠 때 행사 이력과 코멘트는 사라지지 않습니다.",
      "홈의 연말 명함 정리에서 사진 없음·이메일 없음·전화 없음·담당자 없음 숫자를 보고 눌러서 바로 정리하세요.",
      "발송 센터에서 대상을 골라 초대 메일 명단을 만들 수 있습니다. 연락처에서 선택한 사람들 이메일만 복사하는 방법도 있어요.",
    ],
  },
  {
    title: "자주 묻는 것",
    items: [
      "명함을 잘못 등록했어요: 상세 화면 아래 연락처 정보 수정에서 고치세요. 변경 이력이 남습니다.",
      "같은 사람이 두 명 있어요: 검수·중복에서 합치세요.",
      "담당자를 바꾸고 싶어요: 연락처에서 체크해서 선택 바에서 새 담당자를 지정하세요.",
      "사진이 없어요: 매주 자동 갱신 때 채워집니다. 급하면 상세 화면에서 직접 사진을 올릴 수 있어요.",
    ],
  },
];

export default function HelpPage() {
  return (
    <main className="flex w-full flex-col gap-4 px-4 py-4 xl:px-6">
      <section className="rounded-3xl border border-cyan-200 bg-cyan-50 p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-950">사용 매뉴얼</h1>
        <p className="mt-2 text-sm leading-6 text-slate-700">
          명함은 찍어서 넣고, 행사 후에는 한 줄 코멘트를 남기고, 초청할 때는 핵심 인사 추천을 보세요.
          사진·약력·팔로워는 자동으로 채워집니다.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm font-semibold">
          <Link href="/upload" className="rounded-full bg-cyan-600 px-4 py-2 text-white">명함 등록하기</Link>
          <Link href="/cards" className="rounded-full bg-white px-4 py-2 text-cyan-900">연락처 보기</Link>
          <Link href="/events" className="rounded-full bg-white px-4 py-2 text-cyan-900">행사 보기</Link>
        </div>
      </section>
      <div className="grid gap-4 xl:grid-cols-2">
        {sections.map((section) => (
          <section key={section.title} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-950">{section.title}</h2>
            <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-700">
              {section.items.map((item) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
