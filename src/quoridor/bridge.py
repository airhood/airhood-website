# 화면과 quoridor_ai.py 를 잇는 코드. 규칙 판정과 AI 탐색은 모두 quoridor_ai.py 의 함수를 쓴다.
import json
from quoridor_ai import MCTSBitwise_2113 as M

START = (4, 76, 10, 10, 0, 0, 0, 0)  # pos0, pos1, wcnt0, wcnt1, wall_h, wall_v, turn, pivot_mask
state = START
mcts = M()


def winner(s):
    if s[0] // 9 == 8:
        return 0
    if s[1] // 9 == 0:
        return 1
    return None


def legal_actions(s):
    pos0, pos1, wc0, wc1, wall_h, wall_v, turn, pivot = s
    if winner(s) is not None:
        return []
    cur, opp = (pos0, pos1) if turn == 0 else (pos1, pos0)
    actions = M._valid_moves(cur, opp, *M._blocked(wall_h, wall_v))
    left = wc0 if turn == 0 else wc1
    for d, base in ((0, 81), (1, 162)):
        for i in range(81):
            if M._wall_geom_ok(wall_h, wall_v, pivot, left, i % 9, i // 9, d):
                bit = 1 << i
                if M._has_path(pos0, pos1, wall_h | (bit if d == 0 else 0), wall_v | (bit if d == 1 else 0)):
                    actions.append(base + i)
    return actions


def view(visits=None, rate=None, last=None):
    s = state
    walls = [[i % 9, i // 9, d] for d, bits in ((0, s[4]), (1, s[5])) for i in range(81) if bits >> i & 1]
    return json.dumps({'pos': s[:2], 'left': s[2:4], 'walls': walls, 'turn': s[6],
                       'winner': winner(s), 'legal': legal_actions(s), 'visits': visits, 'rate': rate, 'last': last})


def new_game():
    global state, mcts
    state, mcts = START, M()
    return view()


def play(action):
    global state
    if action not in legal_actions(state):
        raise ValueError(f'둘 수 없는 수: {action}')
    state = M._apply_action_bitwise(state, action)
    return view(last=action)


def ai_move(time_limit):
    global state, mcts
    old = mcts.transposition_table.get(state)
    before = old.visits if old else 0
    try:
        action = mcts.search(state, time_limit=time_limit)
    except RecursionError:
        # 판이 길어지면 지난 트리를 재귀로 훑다가 한도를 넘는다. 트리를 비우고 다시 탐색한다
        mcts, before = M(), 0
        action = mcts.search(state, time_limit=time_limit)
    root = mcts.transposition_table.get(state)
    # 뻔한 수는 탐색 없이 바로 두므로, 그때는 0 (화면에서 숨김)
    visits = root.visits if root and root.visits > before else 0
    if action not in legal_actions(state):
        raise ValueError(f'AI 가 규칙에 없는 수를 골랐습니다: {action}')
    # 고른 수의 자식 노드 평균값 = 그 수를 둔 AI 가 본 승률
    child = root.children.get(action) if visits else None
    rate = child.value() if child and child.visits else None
    state = M._apply_action_bitwise(state, action)
    return view(visits, rate, action)
