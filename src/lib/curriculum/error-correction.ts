export type ErrorCorrectionItemId =
  | "place-particle"
  | "past-tense"
  | "subject-honorific"
  | "double-passive"
  | "honorific-subject"
  | "quotation-ending"
  | "subject-predicate-memory"
  | "subject-predicate-interval"
  | "connection-parallel"
  | "connection-cause"
  | "length-weekend"
  | "length-flower";

export type ErrorCorrectionItem = {
  id: ErrorCorrectionItemId;
  title: string;
  focus: string;
  context: string;
  tokens: string[];
  incorrectTokenIndexes: number[];
  acceptedCorrections: string[];
  reasonKeywords: string[];
  selectionHint: string;
  correctionHint: string;
  reasonHint: string;
  explanation: string;
  selectionPrompt?: string;
};

export const errorCorrectionItems: ErrorCorrectionItem[] = [
  {
    id: "place-particle",
    title: "장소에 맞는 조사 고치기",
    focus: "문장 성분과 조사",
    context: "공을 찬 장소가 운동장이라는 뜻이 분명하게 드러나도록 고쳐 보세요.",
    tokens: ["학생이", "운동장을", "공을", "찼다."],
    incorrectTokenIndexes: [1],
    acceptedCorrections: ["학생이 운동장에서 공을 찼다."],
    reasonKeywords: ["에서", "장소", "부사어", "조사"],
    selectionHint: "‘공을 찬 곳’을 나타내야 하는 말에 어떤 조사가 붙었는지 살펴보세요.",
    correctionHint: "장소에서 행동이 일어났음을 나타내는 조사를 떠올려 보세요.",
    reasonHint: "바꾼 조사가 장소와 행동의 관계를 어떻게 나타내는지 설명해 보세요.",
    explanation: "행동이 일어난 장소에는 조사 ‘에서’를 써서 ‘운동장에서’라고 표현합니다."
  },
  {
    id: "past-tense",
    title: "시간에 맞는 시제 고치기",
    focus: "시간 표현과 시제",
    context: "‘어제’ 일어난 일을 말하는 문장입니다. 시간 표현과 서술어가 어울리는지 살펴보세요.",
    tokens: ["나는", "어제", "도서관에", "갈 것이다."],
    incorrectTokenIndexes: [3],
    acceptedCorrections: ["나는 어제 도서관에 갔다."],
    reasonKeywords: ["어제", "과거", "시제", "시간"],
    selectionHint: "시간을 나타내는 ‘어제’와 문장 끝의 시간이 서로 맞는지 살펴보세요.",
    correctionHint: "이미 끝난 일을 나타내는 과거 시제로 바꾸어 보세요.",
    reasonHint: "‘어제’와 어떤 시제가 어울리는지 밝혀 보세요.",
    explanation: "‘어제’는 이미 지난 시간을 가리키므로 서술어도 과거 시제인 ‘갔다’로 써야 합니다."
  },
  {
    id: "subject-honorific",
    title: "주체에 맞는 높임 표현 고치기",
    focus: "주체 높임",
    context: "말하는 사람이 할머니의 행동을 높여 말하는 상황입니다.",
    tokens: ["할머니께서", "진지를", "먹었다."],
    incorrectTokenIndexes: [2],
    acceptedCorrections: ["할머니께서 진지를 드셨다."],
    reasonKeywords: ["높임", "주체", "할머니", "드시"],
    selectionHint: "높여야 할 사람이 누구인지, 그 사람의 행동을 나타내는 말이 무엇인지 찾아보세요.",
    correctionHint: "‘먹다’를 높여 말하는 어휘와 높임 선어말 어미를 함께 떠올려 보세요.",
    reasonHint: "행동의 주체를 왜 높여야 하는지 설명해 보세요.",
    explanation: "주체인 할머니를 높여야 하므로 ‘먹었다’ 대신 높임 표현인 ‘드셨다’를 씁니다."
  },
  {
    id: "double-passive",
    title: "겹친 피동 표현 고치기",
    focus: "피동 표현",
    context: "바람 때문에 문이 열린 상황을 자연스럽게 나타내는 문장으로 고쳐 보세요.",
    tokens: ["문이", "바람에", "열려졌다."],
    incorrectTokenIndexes: [2],
    acceptedCorrections: ["문이 바람에 열렸다."],
    reasonKeywords: ["피동", "이중", "겹", "열리"],
    selectionHint: "문이 스스로 행동한 것이 아니라 열린 상태가 되었음을 나타내는 말에 주목하세요.",
    correctionHint: "피동의 뜻을 한 번만 나타내도록 간결하게 고쳐 보세요.",
    reasonHint: "피동 표현이 어떻게 겹쳐 있는지 설명해 보세요.",
    explanation: "‘열리다’에 이미 피동의 뜻이 있으므로 ‘-어지다’를 다시 붙이지 않고 ‘열렸다’라고 씁니다."
  },
  {
    id: "honorific-subject",
    title: "행동 주체에 맞게 높임 고치기",
    focus: "주체 높임과 겸양",
    context: "선생님이 학생에게 부탁한 일을 학생이 전하는 상황입니다.",
    tokens: ["선생님이", "학생에게", "조용히", "하라고", "부탁드렸다."],
    incorrectTokenIndexes: [4],
    acceptedCorrections: ["선생님이 학생에게 조용히 하라고 부탁하셨다."],
    reasonKeywords: ["높임", "주체", "선생님", "하셨"],
    selectionHint: "부탁한 사람이 선생님일 때, 그 행동을 낮추는 말이 알맞은지 살펴보세요.",
    correctionHint: "행동의 주체인 선생님을 높이는 서술어로 바꾸어 보세요.",
    reasonHint: "누구의 행동을 높이는 표현인지 밝혀 보세요.",
    explanation: "부탁한 주체가 선생님이므로 겸양 표현 ‘부탁드렸다’가 아니라 주체 높임 표현 ‘부탁하셨다’를 씁니다."
  },
  {
    id: "quotation-ending",
    title: "인용 표현 고치기",
    focus: "간접 인용",
    context: "민지가 한 말을 다른 사람이 간접적으로 전하는 문장입니다.",
    tokens: ["민지는", "내일", "발표할", "거야라고", "말했다."],
    incorrectTokenIndexes: [3],
    acceptedCorrections: ["민지는 내일 발표할 거라고 말했다."],
    reasonKeywords: ["인용", "라고", "간접", "거라고"],
    selectionHint: "다른 사람의 말을 전할 때 인용을 나타내는 조사가 어디에 붙는지 살펴보세요.",
    correctionHint: "‘것이라고’가 줄어든 간접 인용 표현을 떠올려 보세요.",
    reasonHint: "다른 사람의 말을 간접적으로 옮길 때 어떤 표현을 쓰는지 설명해 보세요.",
    explanation: "간접 인용에서는 ‘것이라고’가 준 ‘거라고’를 써서 ‘발표할 거라고 말했다’라고 표현합니다."
  }
];

export const sentenceRevisionItems: ErrorCorrectionItem[] = [
  {
    id: "subject-predicate-memory",
    title: "주어와 서술어가 호응하도록 고치기",
    focus: "주어·서술어 호응",
    context: "주어와 서술어의 관계가 자연스럽도록 문장을 고쳐 보세요.",
    tokens: ["그때", "친구들과", "자전거를 탔던 일이", "가장 아름다운 추억이라고", "생각한다."],
    incorrectTokenIndexes: [2],
    acceptedCorrections: [
      "나는 그때 친구들과 자전거를 탔던 일을 가장 아름다운 추억으로 생각한다.",
      "나는 친구들과 자전거를 탔던 일을 가장 아름다운 추억으로 생각한다."
    ],
    reasonKeywords: ["주어", "서술어", "호응", "나는", "일을"],
    selectionHint: "‘생각한다’의 주체가 문장에 드러나는지 살펴보세요.",
    correctionHint: "‘누가 무엇을 추억으로 생각한다’의 짜임으로 다시 써 보세요.",
    reasonHint: "고친 문장의 주어와 서술어가 어떻게 호응하는지 설명해 보세요.",
    explanation: "‘생각한다’의 주체인 ‘나는’을 밝히고, 생각하는 대상에는 목적격 조사 ‘을’을 써야 주어와 서술어의 관계가 자연스럽습니다."
  },
  {
    id: "subject-predicate-interval",
    title: "조사와 서술어가 호응하도록 고치기",
    focus: "주어·서술어 호응",
    context: "‘늘어나다’와 어울리는 문장 성분을 찾아 조사까지 바르게 고쳐 보세요.",
    tokens: ["사람이 붐비는 시간에는", "버스 배차 간격을 늘어나야 한다."],
    incorrectTokenIndexes: [1],
    acceptedCorrections: ["사람이 붐비는 시간에는 버스 배차 간격이 늘어나야 한다."],
    reasonKeywords: ["주어", "주격", "서술어", "호응", "늘어나는 대상"],
    selectionHint: "‘무엇이 늘어나다’라고 물었을 때 답이 되는 부분의 조사를 살펴보세요.",
    correctionHint: "‘늘어나다’의 주어가 되도록 ‘배차 간격’ 뒤의 조사를 바꾸어 보세요.",
    reasonHint: "‘배차 간격’이 문장에서 어떤 성분이 되었는지 설명해 보세요.",
    explanation: "‘늘어나다’의 주어는 ‘버스 배차 간격’이므로 목적격 조사 ‘을’이 아니라 주격 조사 ‘이’를 써야 합니다."
  },
  {
    id: "connection-parallel",
    title: "나란한 내용의 접속 표현 고치기",
    focus: "문장 접속",
    context: "두 행동이 나란히 이어진다는 뜻이 드러나도록 연결 표현을 고쳐 보세요.",
    tokens: ["인간은", "한편으로는 자연에 순응하면서,", "다른 한편으로는 자연을 이용했지만", "살아왔다."],
    incorrectTokenIndexes: [2],
    acceptedCorrections: ["인간은 한편으로는 자연에 순응하면서, 다른 한편으로는 자연을 이용하면서 살아왔다."],
    reasonKeywords: ["나열", "대등", "나란", "면서", "접속"],
    selectionHint: "앞부분과 뒷부분이 대조되는지, 나란히 이루어지는지 생각해 보세요.",
    correctionHint: "앞의 ‘순응하면서’와 같은 관계가 드러나는 연결 표현을 사용해 보세요.",
    reasonHint: "두 행동 사이의 의미 관계와 사용한 연결 표현을 함께 설명해 보세요.",
    explanation: "자연에 순응하는 일과 자연을 이용하는 일은 함께 이루어진 행동이므로 두 절을 ‘-면서’로 나란히 연결하는 것이 자연스럽습니다."
  },
  {
    id: "connection-cause",
    title: "원인과 결과에 맞게 문장 연결하기",
    focus: "문장 접속",
    context: "앞절이 뒤 절의 원인이 되도록 알맞은 연결 표현을 사용해 보세요.",
    tokens: ["비가 많이 왔기 때문에", "운동장이 젖었지만", "체육 수업은 교실에서 진행되었다."],
    incorrectTokenIndexes: [1],
    acceptedCorrections: [
      "비가 많이 와서 운동장이 젖었기 때문에 체육 수업은 교실에서 진행되었다.",
      "비가 많이 와 운동장이 젖었기 때문에 체육 수업은 교실에서 진행되었다."
    ],
    reasonKeywords: ["원인", "결과", "때문", "어서", "접속"],
    selectionHint: "운동장이 젖은 일과 체육 수업 장소가 바뀐 일이 대조 관계인지 살펴보세요.",
    correctionHint: "뒤의 결과가 일어난 까닭을 나타내는 연결 표현으로 바꾸어 보세요.",
    reasonHint: "어떤 일이 원인이고 어떤 일이 결과인지 설명해 보세요.",
    explanation: "운동장이 젖은 것은 체육 수업이 교실에서 진행된 원인이므로 대조를 나타내는 ‘-지만’ 대신 원인을 나타내는 표현을 써야 합니다."
  },
  {
    id: "length-weekend",
    title: "긴 문장을 읽기 쉽게 나누기",
    focus: "문장 길이 조절",
    context: "여러 사건이 한 문장에 이어져 있습니다. 흐름이 잘 보이도록 여러 문장으로 나누어 보세요.",
    tokens: [
      "토요일은 휴일이라 늦잠을 잤고,",
      "친구들과 약속한 일이 생각나서 서둘러 준비했으며,",
      "버스를 놓칠까 봐 정류장까지 뛰었고,",
      "마침내 약속 장소에 도착했다."
    ],
    incorrectTokenIndexes: [0, 1, 2],
    acceptedCorrections: [
      "토요일은 휴일이라 늦잠을 잤다. 친구들과 약속한 일이 생각나서 서둘러 준비했다. 버스를 놓칠까 봐 정류장까지 뛰었고, 마침내 약속 장소에 도착했다.",
      "토요일은 휴일이라 늦잠을 잤다. 친구들과 약속한 일이 생각나 서둘러 준비했다. 버스를 놓칠까 봐 정류장까지 뛰었고 마침내 약속 장소에 도착했다."
    ],
    reasonKeywords: ["길", "나누", "사건", "순서", "읽기"],
    selectionHint: "한 문장 안에서 새로운 사건이 시작되는 경계를 모두 골라 보세요.",
    correctionHint: "늦잠, 준비, 이동의 세 흐름이 각각 드러나도록 두세 문장으로 나누어 보세요.",
    reasonHint: "문장을 나누자 사건의 순서나 읽기 쉬운 정도가 어떻게 달라졌는지 설명해 보세요.",
    explanation: "새로운 사건이 시작되는 지점에서 문장을 나누면 늦잠을 잔 일, 준비한 일, 이동한 일이 순서대로 또렷하게 드러납니다.",
    selectionPrompt: "새로운 사건이 시작되어 문장을 나누면 좋을 경계를 모두 골라 보세요."
  },
  {
    id: "length-flower",
    title: "반복을 줄이고 문장 나누기",
    focus: "문장 길이 조절",
    context: "같은 말이 지나치게 반복되는 긴 문장을 간결하고 읽기 쉽게 다듬어 보세요.",
    tokens: ["사람들은", "꽃을", "사랑하는데,", "꽃을", "오래 보고 싶어서", "꽃이 피는", "산길을 찾아가고,", "산길을 걸으며", "꽃을", "가까이에서 바라본다."],
    incorrectTokenIndexes: [1, 3, 5, 8],
    acceptedCorrections: [
      "사람들은 꽃을 사랑해 꽃이 핀 산길을 찾아간다. 그곳을 걸으며 꽃을 가까이에서 바라본다.",
      "사람들은 꽃을 오래 보고 싶어 산길을 찾아간다. 그곳을 걸으며 꽃을 가까이에서 바라본다."
    ],
    reasonKeywords: ["반복", "간결", "나누", "길이", "읽기"],
    selectionHint: "짧은 범위 안에서 같은 명사가 몇 번 되풀이되는지 찾아 모두 표시해 보세요.",
    correctionHint: "‘꽃’과 ‘산길’의 반복을 줄이고, 내용의 흐름에 따라 두 문장으로 나누어 보세요.",
    reasonHint: "반복을 줄이고 문장을 나누었을 때 무엇이 더 분명해졌는지 설명해 보세요.",
    explanation: "같은 명사의 불필요한 반복을 줄이고 행동의 흐름에 따라 문장을 나누면 뜻을 더 빠르고 정확하게 이해할 수 있습니다.",
    selectionPrompt: "지나치게 반복되어 문장을 길게 만드는 말을 모두 골라 보세요."
  }
];

export const allErrorCorrectionItems = [...errorCorrectionItems, ...sentenceRevisionItems];

export function getErrorCorrectionItem(id: string) {
  return allErrorCorrectionItems.find((item) => item.id === id) ?? errorCorrectionItems[0];
}

function normalizeSentence(value: string) {
  return value.normalize("NFKC").replace(/[“”‘’'".,!?]/g, "").replace(/\s+/g, "").toLowerCase();
}

export function checkErrorCorrectionRevision(item: ErrorCorrectionItem, correction: string, reason: string) {
  const normalizedCorrection = normalizeSentence(correction);
  const normalizedReason = normalizeSentence(reason);
  return {
    correctionAccepted: item.acceptedCorrections.some((answer) => normalizeSentence(answer) === normalizedCorrection),
    reasonAccepted: item.reasonKeywords.some((keyword) => normalizedReason.includes(normalizeSentence(keyword)))
  };
}
