# JIPAN 여러 컴퓨터 작업 가이드

JIPAN은 GitHub Private Repository를 중앙 저장소로 사용한다. 사용자가 Git 명령을 외울 필요는 없다. 컴퓨터를 옮길 때 아래 문장을 Codex에게 말하면 된다.

## A. 작업을 시작할 때 Codex에게 할 말

> JIPAN 작업 시작하자. AGENTS.md와 docs/PROJECT_HANDOFF.md를 읽고 GitHub와 현재 컴퓨터의 상태를 먼저 비교해. 안전하면 최신 상태로 맞추고, 문제가 있으면 수정하지 말고 나에게 알려줘.

Codex가 먼저 현재 컴퓨터에 저장되지 않은 작업이 있는지, 사용 중인 branch가 맞는지, GitHub와 같은 상태인지 확인하도록 한다. 다른 컴퓨터에서 만든 변경이 있더라도 무조건 합치지 않고, 충돌 위험이 있으면 먼저 보고받는다.

새 MacBook에서 처음 시작한다면 GitHub의 Private Repository `https://github.com/sjh0819/jipan.git`을 안전하게 clone하고, 위 문서들을 읽은 뒤 상태를 확인해 달라고 요청한다. GitHub 로그인은 본인의 계정과 정상적인 브라우저 인증 절차를 사용한다.

## B. 작업을 끝내고 다른 컴퓨터로 이동할 때 Codex에게 할 말

> 오늘 작업을 종료할게. 변경사항과 테스트 결과를 확인하고, 필요하면 docs/PROJECT_HANDOFF.md를 갱신해. 안전하면 commit하고 GitHub에 push한 다음 로컬과 GitHub가 같은 상태인지 확인해줘.

Codex가 변경 파일과 테스트를 확인한 뒤에만 저장 지점을 만들고 GitHub에 올리도록 한다. FAIL이 있거나 다른 작업과 충돌하면 자동으로 덮어쓰거나 force push하지 않고 먼저 보고받는다.

## 네 가지 말의 뜻

- **commit:** 현재 작업을 나중에 다시 찾을 수 있도록 이름을 붙여 저장한 지점
- **push:** 현재 컴퓨터의 commit을 GitHub에 올리는 작업
- **pull:** GitHub의 최신 commit을 현재 컴퓨터로 받는 작업
- **GitHub:** OMEN, MacBook 등 여러 컴퓨터 사이에서 검증된 작업을 전달하는 중앙 저장소

`pull`이나 `push`는 다른 컴퓨터의 작업과 충돌할 수 있으므로 무조건 실행하지 않는다. Codex에게 위 문장으로 요청하면 먼저 안전 상태를 확인하고, 문제가 있을 때는 파일을 고치기 전에 사용자에게 알려야 한다.
