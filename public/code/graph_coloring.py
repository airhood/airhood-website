import copy

def Circle(n, x):
    if n % 2 == 0:
        return (x - 1) ** n + (x - 1)
    else:
        return (x - 1) ** n - (x - 1)

def Linear(n, x):
    return x * ((x - 1) ** (n - 1))

def Isolated(n, x):
    return x**n

def Merge(arr1, arr2):
    return list(set(arr1 + arr2))

def isCircle(m_graph, v_remove):
    degree_count = {}
    visited = set()

    for i in range(len(m_graph)):
        if i in v_remove:
            continue
        degree = 0
        for neighbor in m_graph[i]:
            if neighbor not in v_remove:
                degree += 1
        if degree != 2:
            return False
        degree_count[i] = degree

    if not degree_count:
        return False

    start_node = next(iter(degree_count))

    def dfs(node, parent):
        visited.add(node)
        for neighbor in m_graph[node]:
            if neighbor in v_remove or neighbor == parent:
                continue
            if neighbor in visited:
                continue
            dfs(neighbor, node)

    dfs(start_node, -1)

    return len(visited) == len(degree_count)

def isLinear(m_graph, v_remove):
    degree_count = {}
    visited = set()

    for i in range(len(m_graph)):
        if i in v_remove:
            continue
        degree = 0
        for neighbor in m_graph[i]:
            if neighbor not in v_remove:
                degree += 1
        degree_count[i] = degree

    ends = [node for node, deg in degree_count.items() if deg == 1]
    if len(ends) != 2:
        return False

    for node, deg in degree_count.items():
        if deg not in [1, 2]:
            return False

    def dfs(node, parent):
        visited.add(node)
        for neighbor in m_graph[node]:
            if neighbor in v_remove or neighbor == parent:
                continue
            if neighbor in visited:
                continue
            dfs(neighbor, node)

    dfs(ends[0], -1)

    return len(visited) == len(degree_count)

def getIsolatedNodes(m_graph, v_remove):
    isolated_nodes = []
    for i in range(len(m_graph)):
        if i in v_remove:
            continue
        if all(neighbor in v_remove for neighbor in m_graph[i]):
            isolated_nodes.append(i)
    return isolated_nodes

def get_unique_edges(graph):
    edges = set()
    for node, neighbors in enumerate(graph):
        for neighbor in neighbors:
            if node < neighbor:
                edges.add((node, neighbor))
    return sorted(edges)

def DC_Mergefit(colors, m_graph, m_edge=[], v_remove=[], depth=1):
    if len(m_edge) == 0:
        m_edge = get_unique_edges(m_graph)
    isolated_nodes = getIsolatedNodes(m_graph, v_remove)
    if len(isolated_nodes) > 0:
        iso_val = Isolated(len(isolated_nodes), colors)
        activated_node_count = len(m_graph) - len(v_remove)

        if activated_node_count == len(isolated_nodes):
            return iso_val

        iv_remove = copy.deepcopy(v_remove)
        for i in range(len(isolated_nodes)):
            iv_remove.append(isolated_nodes[i])

        other_val = DC_Mergefit(colors, m_graph, m_edge, iv_remove, depth + 1)
        return iso_val * other_val

    if isCircle(m_graph, v_remove):
        return Circle(len(m_graph) - len(v_remove), colors)

    if isLinear(m_graph, v_remove):
        return Linear(len(m_graph) - len(v_remove), colors)

    x, y = m_edge[0]

    l_graph = copy.deepcopy(m_graph)
    l_graph[x].remove(y)
    l_graph[y].remove(x)
    l_edge = copy.deepcopy(m_edge)
    del l_edge[0]

    s_graph = copy.deepcopy(l_graph)
    s_edge = copy.deepcopy(l_edge)
    sm_cnt = Merge(s_graph[x], s_graph[y])
    for i in range(len(s_graph[x])):
        s_graph[s_graph[x][i]].remove(x)
        p, q = min(x, s_graph[x][i]), max(x, s_graph[x][i])
        s_edge.remove((p, q))
    s_graph[x] = []
    for i in range(len(s_graph[y])):
        s_graph[s_graph[y][i]].remove(y)
        p, q = min(y, s_graph[y][i]), max(y, s_graph[y][i])
        s_edge.remove((p, q))
    s_graph[y] = []

    s_graph[y] = sm_cnt
    for i in range(len(sm_cnt)):
        s_graph[sm_cnt[i]].append(y)
        p, q = min(y, sm_cnt[i]), max(y, sm_cnt[i])
        s_edge.append((p, q))
    sv_remove = copy.deepcopy(v_remove)
    sv_remove.append(x)

    l_val = DC_Mergefit(colors, l_graph, l_edge, v_remove, depth + 1)
    s_val = DC_Mergefit(colors, s_graph, s_edge, sv_remove, depth + 1)
    return l_val - s_val


M, N, X = map(int, input().split())
a = [[] for _ in range(M)]

for _ in range(N):
    A, B = map(int, input().split())
    a[A].append(B)
    a[B].append(A)

result = DC_Mergefit(X, a)
print(result)