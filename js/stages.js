(function (global) {
  'use strict';

  var GT = (global.GraphTake = global.GraphTake || {});

  var STAGES = [
    {
      id: 'mini-intro',
      order: 1,
      title: '小さな基本形',
      shortTitle: '1. 基本',
      badge: '導入',
      description: '例題の図を半分にした小さな盤面です。残っている辺の数を数えてみましょう。',
      goalSummary: '先手がうまく進むと勝ち筋をつかめます。',
      nodes: [
        { id: 'S', x: 0, y: 1, label: 'S' },
        { id: 'T1', x: 1.3, y: 0, label: 'A' },
        { id: 'M1', x: 1.3, y: 1, label: 'B' },
        { id: 'B1', x: 1.3, y: 2, label: 'C' },
        { id: 'T2', x: 2.6, y: 0, label: 'D' },
        { id: 'M2', x: 2.6, y: 1, label: 'E' },
        { id: 'B2', x: 2.6, y: 2, label: 'F' }
      ],
      edges: [
        ['S', 'T1'], ['S', 'M1'], ['S', 'B1'],
        ['T1', 'M1'], ['M1', 'B1'],
        ['T1', 'T2'], ['T1', 'M2'], ['M1', 'M2'], ['B1', 'M2'], ['B1', 'B2'],
        ['T2', 'M2'], ['B2', 'M2']
      ],
      start: 'S',
      conceptTag: '偶数・奇数の次数',
      hints: [
        '各点から出ている「まだ通っていない辺」の本数（次数）を数えてみましょう。「次数・奇点」レンズをオンにすると見やすくなります。',
        'スタート S（3本）と右中央の E（5本）だけが奇数本です。ほかの点はすべて偶数本なので、入ったら必ず出てこられます。',
        '行き止まりになれるのは、最初の出発点 S を除くと E だけです。辺は全部で12本（偶数）で、E は途中の寄り道で何度か通り抜けることもできます。最後に「どちらの番で E に行き詰まるか」を、例題（19本）と見比べてみましょう。'
      ],
      en: {
        title: 'Small Starter',
        shortTitle: '1. Intro',
        badge: 'Intro',
        description: 'A smaller version of the original example. Try counting the unused edges at each vertex.',
        goalSummary: 'Player 1 can reach a winning line with careful play.',
        conceptTag: 'Even & odd degrees',
        hints: [
          'Count how many unused edges meet at each vertex (its degree). Turn on the “Degrees & odd” lens to see them clearly.',
          'Only start S (degree 3) and E (degree 5) are odd. Every other vertex is even, so you can always leave after entering.',
          'Besides the start S, only E can ever become a dead end. There are 12 edges (even), and you may pass through E more than once along the way. Compare who gets trapped at E here with the 19-edge example.'
        ]
      }
    },
    {
      id: 'rule-original',
      order: 2,
      title: '例題の図',
      shortTitle: '2. 例題 ★',
      badge: '原図',
      featured: true,
      description: '例題の図です。行き止まりがどこになるか、最初に予想してみましょう。',
      goalSummary: 'どの進み方でも、実は同じ点が最後に行き止まりになります。',
      nodes: [
        { id: 'S', x: 0, y: 1, label: 'S' },
        { id: 'T1', x: 1, y: 0, label: 'T1' },
        { id: 'M1', x: 1, y: 1, label: 'M1' },
        { id: 'B1', x: 1, y: 2, label: 'B1' },
        { id: 'T2', x: 2, y: 0, label: 'T2' },
        { id: 'M2', x: 2, y: 1, label: 'M2' },
        { id: 'B2', x: 2, y: 2, label: 'B2' },
        { id: 'T3', x: 3, y: 0, label: 'T3' },
        { id: 'M3', x: 3, y: 1, label: 'M3' },
        { id: 'B3', x: 3, y: 2, label: 'B3' }
      ],
      edges: [
        ['S', 'T1'], ['S', 'M1'], ['S', 'B1'],
        ['T1', 'M1'], ['M1', 'B1'],
        ['T1', 'T2'], ['T1', 'M2'], ['M1', 'M2'], ['B1', 'M2'], ['B1', 'B2'],
        ['T2', 'M2'], ['M2', 'B2'],
        ['T2', 'T3'], ['T2', 'M3'], ['M2', 'M3'], ['B2', 'M3'], ['B2', 'B3'],
        ['T3', 'M3'], ['M3', 'B3']
      ],
      start: 'S',
      conceptTag: '奇点と偶点',
      hints: [
        'まずは「次数・奇点」レンズで、各点につながっている辺の本数を見てみてください。奇数本の点はいくつありますか？',
        'スタート S は3本、いちばん右中央の M3 は5本です。それ以外の8つの点はすべて偶数本（2本・4本・6本）になっています。',
        '途中の点に「入る・出る」と本数が2本ずつ減ります。そのため、偶数本の点は必ず脱出でき、行き止まりになれるのは M3 だけです。先手は偶数手目では動けず、いつも奇数手目で M3 に飛び込むことになるため、行き止まり負けのルールでは後手がうまく指すと必ず勝てます。'
      ],
      en: {
        title: 'Original Example',
        shortTitle: '2. Example ★',
        badge: 'Original',
        description: 'The classic example graph. Try predicting where the final dead end will be before you start.',
        goalSummary: 'No matter how the game goes, the same vertex always becomes the final dead end.',
        conceptTag: 'Odd & even vertices',
        hints: [
          'Open the “Degrees & odd” lens and check the edge count at each vertex. How many vertices are odd?',
          'Start S has degree 3 and M3 on the far right has degree 5. All other 8 vertices are even (2, 4, or 6).',
          'Entering and leaving a vertex removes 2 edges at a time, so even vertices always let you escape—only M3 can become a dead end. Under the original rule (entering a dead end loses), Player 2 can force a win with careful play.'
        ]
      }
    },
    {
      id: 'euler-return',
      order: 3,
      title: 'スタートへ戻る輪',
      shortTitle: '3. 輪',
      badge: 'オイラー',
      description: 'すべての点から偶数本の辺が出ている図です。最後に動けなくなるのはどの点でしょうか。',
      goalSummary: '一歩踏み出した瞬間、行き止まり候補がスタート地点ただ一つに決まります。',
      nodes: [
        { id: 'S', x: 0, y: 2, label: 'S' },
        { id: 'T1', x: 2, y: 0, label: 'A' },
        { id: 'U1', x: 2, y: 1.3, label: 'B' },
        { id: 'D1', x: 2, y: 2.7, label: 'C' },
        { id: 'B1', x: 2, y: 4, label: 'D' },
        { id: 'M2', x: 3.6, y: 2, label: 'E' },
        { id: 'R', x: 5.2, y: 2, label: 'F' }
      ],
      edges: [
        ['S', 'T1'], ['S', 'U1'], ['S', 'D1'], ['S', 'B1'],
        ['T1', 'U1'], ['U1', 'D1'], ['D1', 'B1'],
        ['T1', 'M2'], ['U1', 'M2'], ['D1', 'M2'], ['B1', 'M2'],
        ['T1', 'R'], ['B1', 'R']
      ],
      start: 'S',
      conceptTag: 'オイラーグラフ',
      hints: [
        'すべての点の次数を数えてみましょう。奇数の点は見つかりますか？',
        'すべての点が偶数本（4本か2本）のグラフを「オイラーグラフ」といいます。先手がスタート S を出ると、S だけ残り3本（奇数）になります。',
        'S に戻ってくるのは必ず偶数手目（後手）か奇数手目（先手）かを考えてみましょう。実はこの盤面は、行き止まり負けのルールでも「動けなくなったら負け」のルールでも、後手が最善を尽くすと勝てる盤面です。'
      ],
      en: {
        title: 'Eulerian Loop',
        shortTitle: '3. Loop',
        badge: 'Eulerian',
        description: 'Every vertex has an even number of edges. Which vertex will be the final dead end?',
        goalSummary: 'After the very first move, only the start vertex can become a dead end.',
        conceptTag: 'Eulerian graph',
        hints: [
          'Check every vertex’s degree. Are there any odd vertices at the start?',
          'A graph where every vertex has even degree (here 2 or 4) is called Eulerian. Once Player 1 leaves S, S becomes the only odd vertex (3 left).',
          'Think about who gets forced back into S when it hits zero. On this board, Player 2 can force a win under both rule sets.'
        ]
      }
    },
    {
      id: 'bipartite-trap',
      order: 4,
      title: '二色のわな',
      shortTitle: '4. 二部',
      badge: '二部グラフ',
      description: '点を2色に塗り分けると、すべての辺が異なる色の点どうしを結んでいる図です。',
      goalSummary: '色の交互移動に注目すると、勝敗がわかります。',
      nodes: [
        { id: 'S', x: 0, y: 1, label: 'S' },
        { id: 'R1', x: 1, y: 0, label: 'B1' },
        { id: 'R2', x: 1, y: 1, label: 'B2' },
        { id: 'R3', x: 1, y: 2, label: 'B3' },
        { id: 'L1', x: 2, y: 0, label: 'A1' },
        { id: 'L2', x: 2, y: 2, label: 'A2' },
        { id: 'R4', x: 3, y: 0, label: 'B4' },
        { id: 'R5', x: 3, y: 1, label: 'B5' },
        { id: 'R6', x: 3, y: 2, label: 'B6' },
        { id: 'L3', x: 4, y: 1, label: 'A3' }
      ],
      edges: [
        ['S', 'R1'], ['S', 'R2'], ['S', 'R3'],
        ['L1', 'R1'], ['L1', 'R2'], ['L1', 'R4'], ['L1', 'R5'],
        ['L2', 'R2'], ['L2', 'R3'], ['L2', 'R5'], ['L2', 'R6'],
        ['L3', 'R4'], ['L3', 'R6']
      ],
      start: 'S',
      conceptTag: '二部グラフ',
      hints: [
        '「二色（二部）」レンズをオンにしてみてください。辺はいつも違う色の点どうしを結んでいます。',
        '先手は1手目・3手目・5手目……で必ず右グループ（B側）に着きます。後手はいつも左グループ（A側）に着きます。',
        '先手が S を離れたあと、A側（S, A1, A2, A3）の残り次数はすべて偶数になります。そのため後手は、どの辺を選んでも必ず脱出でき、行き止まり負けのルールでは適当に指しても後手が勝ちます。'
      ],
      en: {
        title: 'Two-Color Trap',
        shortTitle: '4. Bipartite',
        badge: 'Bipartite',
        description: 'Vertices can be colored in two shades so every edge links different colors.',
        goalSummary: 'Watching which color each player lands on reveals the winner right away.',
        conceptTag: 'Bipartite graph',
        hints: [
          'Turn on the “Two-color (bipartite)” lens. Notice how every edge connects opposite colors.',
          'Player 1 always lands in group B (moves 1, 3, 5…), while Player 2 always lands in group A.',
          'After Player 1 leaves S, every vertex in group A (S, A1, A2, A3) has even remaining degree. That means Player 2 can always escape and wins under the original rule even by playing randomly.'
        ]
      }
    },
    {
      id: 'bridge-island',
      order: 5,
      title: '一本橋の島',
      shortTitle: '5. 橋',
      badge: '橋',
      description: '左の島と右の三角形の島が、一本の橋（M1–M2）で結ばれています。',
      goalSummary: 'いつ橋を渡るかが勝敗の分かれ目になります。',
      nodes: [
        { id: 'S', x: 0, y: 1, label: 'S' },
        { id: 'A', x: 1, y: 0, label: 'A' },
        { id: 'B', x: 1, y: 2, label: 'B' },
        { id: 'M1', x: 2, y: 1, label: 'M1' },
        { id: 'M2', x: 3.4, y: 1, label: 'M2' },
        { id: 'D', x: 4.6, y: 0.2, label: 'D' },
        { id: 'E', x: 4.6, y: 1.8, label: 'E' }
      ],
      edges: [
        ['S', 'A'], ['S', 'B'], ['S', 'M1'],
        ['A', 'M1'], ['B', 'M1'],
        ['M1', 'M2'],
        ['M2', 'D'], ['M2', 'E'], ['D', 'E']
      ],
      start: 'S',
      conceptTag: '橋（切断辺）',
      hints: [
        '「橋」レンズをオンにすると、一度渡るともう戻れない辺（M1–M2）が浮かび上がります。',
        '右の島は3本の辺でできた三角形です。橋を渡って M2 に着いた直後、次に動く人が「3本」の三角形を回ることになります。',
        '三角形（3本）を先に入らせた方が負けです。初手で S→M1 と進むと、後手に橋を渡るタイミングを握られてしまいます。左の島でうまく手番を調整しましょう。'
      ],
      en: {
        title: 'One-Bridge Island',
        shortTitle: '5. Bridge',
        badge: 'Bridge',
        description: 'The left island and the right triangle are joined by a single bridge (M1–M2).',
        goalSummary: 'Choosing when to cross the bridge decides the game.',
        conceptTag: 'Bridge (cut-edge)',
        hints: [
          'Turn on the “Bridges” lens to highlight the single no-return edge M1–M2.',
          'The right island is a 3-edge triangle. Whoever crosses to M2 forces the opponent to start walking around those 3 edges.',
          'The player forced to begin the triangle loses. Moving S→M1 on turn 1 hands the bridge timing to Player 2—manage the tempo on the left island first.'
        ]
      }
    },
    {
      id: 'four-odds',
      order: 6,
      title: '分かれ道の迷宮',
      shortTitle: '6. 迷宮',
      badge: '複数奇点',
      description: '奇数の次数を持つ点がいくつもある盤面です。行き止まりの候補が複数あります。',
      goalSummary: '握手補題の通り、奇点の数はいつも偶数個になります。',
      nodes: [
        { id: 'S', x: 0, y: 1, label: 'S' },
        { id: 'A', x: 1.3, y: 0, label: 'A' },
        { id: 'B', x: 1.3, y: 1, label: 'B' },
        { id: 'C', x: 1.3, y: 2, label: 'C' },
        { id: 'D', x: 2.7, y: 0, label: 'D' },
        { id: 'E', x: 2.7, y: 1, label: 'E' },
        { id: 'F', x: 2.7, y: 2, label: 'F' },
        { id: 'G', x: 4.0, y: 1, label: 'G' }
      ],
      edges: [
        ['S', 'A'], ['S', 'B'], ['S', 'C'],
        ['A', 'B'], ['A', 'D'], ['B', 'E'], ['C', 'F'],
        ['D', 'E'], ['E', 'F'],
        ['D', 'G'], ['E', 'G'], ['F', 'G']
      ],
      start: 'S',
      conceptTag: '握手補題',
      hints: [
        '奇点の数を数えてみてください。すべての点の次数の合計は「辺の数×2」（偶数）になるため、奇点はいつも偶数個あります（握手補題）。',
        '行き止まり候補が複数あるので、どの奇点でゲームを終えるかを自分で選ぶことができます。',
        '初手では S→B だけは後手に主導権を奪われます。S→A または S→C から、相手が逃げられない奇点へ誘導してみてください。'
      ],
      en: {
        title: 'Forking Maze',
        shortTitle: '6. Maze',
        badge: 'Multi-odd',
        description: 'Several vertices have odd degree here, creating multiple possible dead ends.',
        goalSummary: 'By the Handshaking Lemma, odd-degree vertices always come in an even count.',
        conceptTag: 'Handshaking Lemma',
        hints: [
          'Count the odd vertices. Because degrees sum to twice the number of edges (always even), there is always an even number of odd vertices.',
          'With multiple dead-end candidates, you have a choice over which odd vertex ends the game.',
          'Only S→B gives Player 2 the initiative on turn 1. Try opening with S→A or S→C to steer your opponent into an odd vertex.'
        ]
      }
    },
    {
      id: 'strategic-peak',
      order: 7,
      title: '戦略の盤面',
      shortTitle: '7. 応用',
      badge: '応用',
      description: '初手の3通りのうち、勝てる道はただ一つだけの盤面です。',
      goalSummary: '数手先と偶奇の組み合わせを読み切りましょう。',
      nodes: [
        { id: 'S', x: 0, y: 1, label: 'S' },
        { id: 'A', x: 1.2, y: 0, label: 'A' },
        { id: 'B', x: 1.2, y: 1, label: 'B' },
        { id: 'C', x: 1.2, y: 2, label: 'C' },
        { id: 'D', x: 2.5, y: 0, label: 'D' },
        { id: 'E', x: 2.5, y: 1, label: 'E' },
        { id: 'F', x: 2.5, y: 2, label: 'F' },
        { id: 'G', x: 3.8, y: 0.4, label: 'G' },
        { id: 'H', x: 3.8, y: 1.6, label: 'H' }
      ],
      edges: [
        ['S', 'A'], ['S', 'B'], ['S', 'C'],
        ['A', 'B'], ['A', 'D'], ['B', 'D'], ['B', 'E'], ['C', 'E'], ['C', 'F'],
        ['D', 'G'], ['E', 'G'], ['E', 'H'], ['F', 'H'], ['G', 'H']
      ],
      start: 'S',
      conceptTag: '読みとパリティ',
      hints: [
        'まずは「次数・奇点」レンズで全体の奇点の位置を確認してみましょう。',
        '右下のルート C–F–H は寄り道が少なく、相手の手を絞りやすい形になっています。',
        'この盤面の初手で先手に勝ち筋が残るのは、下側の S→C ただ一手です。C に進んでからも残り次数を確かめてみましょう。'
      ],
      en: {
        title: 'Strategic Board',
        shortTitle: '7. Challenge',
        badge: 'Challenge',
        description: 'A board where only one of the three opening moves keeps a winning line.',
        goalSummary: 'Combine parity with reading a few moves ahead.',
        conceptTag: 'Lookahead & parity',
        hints: [
          'Turn on “Degrees & odd” first to map out all odd vertices.',
          'The lower route C–F–H has fewer detours, making your opponent’s replies easier to narrow down.',
          'Only S→C keeps a winning strategy for Player 1 on move 1. Keep checking remaining degrees carefully as you go.'
        ]
      }
    }
  ];

  var PUZZLES = [
    {
      id: 'pz-tail',
      order: 1,
      title: '最初の一手',
      difficulty: '基本',
      targetPlayerMoves: 1,
      prompt: '先手の番です。行き止まりまで指して相手を詰ませてください。',
      graphDef: {
        id: 'pz-tail-graph',
        title: '最初の一手',
        nodes: [
          { id: 'S', x: 1.2, y: 1, label: 'S' },
          { id: 'B', x: 0, y: 0.2, label: 'B' },
          { id: 'C', x: 0, y: 1.8, label: 'C' },
          { id: 'A', x: 2.4, y: 1, label: 'A' },
          { id: 'G', x: 3.6, y: 1, label: 'G' }
        ],
        edges: [
          ['S', 'B'], ['B', 'C'], ['C', 'S'],
          ['S', 'A'], ['A', 'G']
        ],
        start: 'S'
      },
      initialPath: ['S'],
      solutionMoves: ['A'],
      hints: [
        '左右に分かれた道の先が、それぞれどんな形か見てみましょう。',
        '一方には通り道が2本あるだけです。進むと相手の選択肢は1つに絞られます。',
        'S→A と進むと、後手は A→G へ進むしかなく、G で行き止まりになります。左の三角形（3本）を先に入ると手番が反転して負けます。'
      ],
      explanation: 'S→A と進むと後手は A→G しか選べず、1手（2手目）で決まります。',
      en: {
        title: 'First Step',
        difficulty: 'Basic',
        prompt: 'Player 1 to move. Play to a dead end and trap the opponent.',
        hints: [
          'Compare the shape of the two branches leaving S.',
          'One branch is a simple two-edge path that leaves the opponent only one move.',
          'Playing S→A forces A→G, ending the game immediately. Entering the 3-edge triangle first hands the tempo over.'
        ],
        explanation: 'Moving S→A forces A→G and ends the game in one player move.'
      }
    },
    {
      id: 'pz-bowtie',
      order: 2,
      title: '橋の先にある三角形',
      difficulty: '基本',
      targetPlayerMoves: 2,
      prompt: '先手の番です。相手を先に三角形へ入らせてください。',
      graphDef: {
        id: 'pz-bowtie-graph',
        title: '橋の先にある三角形',
        nodes: [
          { id: 'S', x: 1.4, y: 1, label: 'S' },
          { id: 'A', x: 0.2, y: 0.2, label: 'A' },
          { id: 'B', x: 0.2, y: 1.8, label: 'B' },
          { id: 'M', x: 2.7, y: 1, label: 'M' },
          { id: 'D', x: 3.9, y: 0.2, label: 'D' },
          { id: 'E', x: 3.9, y: 1.8, label: 'E' }
        ],
        edges: [
          ['S', 'A'], ['A', 'B'], ['B', 'S'],
          ['S', 'M'],
          ['M', 'D'], ['M', 'E'], ['D', 'E']
        ],
        start: 'S'
      },
      initialPath: ['S'],
      solutionMoves: ['M'],
      hints: [
        '「橋」レンズで、一度渡ると戻れない辺を確認してみましょう。',
        '3本の辺からなる三角形は、先に踏み出した側が3手目の終点で詰みます。',
        '初手で S→M と橋を渡ると、後手は右の三角形（3本）を回るしかなく、M に戻って行き止まりになります。'
      ],
      explanation: 'S→M と橋を渡ることで、後手に3本の三角形を最初に踏み出させられます。',
      en: {
        title: 'Triangle Beyond the Bridge',
        difficulty: 'Basic',
        prompt: 'Player 1 to move. Force the opponent into the triangle first.',
        hints: [
          'Use the “Bridges” lens to spot the edge you cannot cross back over.',
          'On a 3-edge triangle, whoever takes the first edge gets trapped after the third.',
          'Crossing S→M forces Player 2 around the right triangle and back into M as a dead end.'
        ],
        explanation: 'Crossing the bridge S→M forces Player 2 to begin the 3-edge triangle and finish at the dead end.'
      }
    },
    {
      id: 'pz-bridge',
      order: 3,
      title: '橋を渡る瞬間',
      stageId: 'bridge-island',
      difficulty: '基本',
      targetPlayerMoves: 2,
      prompt: '現在地は M1、先手の番です。最後まで指し切って勝ちましょう。',
      initialPath: ['S', 'A', 'M1'],
      solutionMoves: ['M2'],
      hints: [
        '左の島に残った辺の数と、右の島の三角形の辺の数を比べてみましょう。',
        '今 M1–M2 を渡る場合と、左の島へ戻る場合で、次に右の島へ入る手番がどう変わるか追ってみましょう。',
        '今 M1→M2 と橋を渡ると、後手は右の3本三角形を最初に踏み出すしかなく、M2 に戻って行き止まりになります。'
      ],
      explanation: 'M1→M2 と橋を渡ることで、後手を3本三角形へ押し込めます。',
      en: {
        title: 'Crossing the Bridge',
        difficulty: 'Basic',
        prompt: 'Player 1 to move at M1. Play out the line to trap the opponent.',
        hints: [
          'Compare the edges left on the left island with the triangle on the right.',
          'Trace whether crossing M1–M2 now or staying on the left gives you the tempo.',
          'Crossing M1→M2 immediately forces Player 2 into the 3-edge triangle, ending back at M2.'
        ],
        explanation: 'Crossing M1→M2 forces Player 2 to enter the 3-edge triangle first and lose at M2.'
      }
    },
    {
      id: 'pz-diagonal',
      order: 4,
      title: 'ななめの道',
      difficulty: '中級',
      targetPlayerMoves: 3,
      prompt: '初手の選択肢は2つです（S→A か S→B）。どちらから入れば勝てるでしょう。',
      graphDef: {
        id: 'pz-diagonal-graph',
        title: 'ななめの道',
        nodes: [
          { id: 'S', x: 0, y: 1, label: 'S' },
          { id: 'A', x: 1.2, y: 0, label: 'A' },
          { id: 'B', x: 1.2, y: 2, label: 'B' },
          { id: 'C', x: 2.4, y: 0, label: 'C' },
          { id: 'D', x: 2.4, y: 2, label: 'D' },
          { id: 'E', x: 3.6, y: 1, label: 'E' }
        ],
        edges: [
          ['S', 'A'], ['S', 'B'],
          ['A', 'C'], ['B', 'D'], ['A', 'D'],
          ['C', 'E'], ['D', 'E'], ['C', 'D']
        ],
        start: 'S'
      },
      initialPath: ['S'],
      solutionMoves: ['A'],
      hints: [
        '「次数・奇点」レンズで、各点から出ている辺の本数を確かめてみましょう。',
        'A は次数3、B は次数2です。S→B と進むと相手は B→D と進み、残りの形を握ります。',
        '初手で S→A と進むと、A から C・D どちらへ相手が進んでも残り辺数の偶奇を先手が保てます。'
      ],
      explanation: '奇点 A を先に取り、相手に応手を限定させることで偶数手目の詰みに誘導できます。',
      en: {
        title: 'The Diagonal Split',
        difficulty: 'Medium',
        prompt: 'Two opening moves (S→A or S→B). Play to the end to find which one wins.',
        hints: [
          'Turn on “Degrees & odd” to compare A and B.',
          'A has degree 3 while B has degree 2. Going to B lets the opponent pass straight through to D.',
          'Opening S→A keeps control of the parity regardless of whether Player 2 replies A→C or A→D.'
        ],
        explanation: 'Stepping into the odd vertex A first keeps parity control and forces Player 2 into the final dead end.'
      }
    },
    {
      id: 'pz-euler',
      order: 5,
      title: 'オイラーの終盤',
      stageId: 'euler-return',
      difficulty: '中級',
      targetPlayerMoves: 2,
      prompt: '現在地は E、先手の番です。行き止まりになるのは常に S です。',
      initialPath: ['S', 'T1', 'U1', 'S', 'D1', 'B1', 'M2'],
      solutionMoves: ['T1'],
      hints: [
        '「行き止まり候補」レンズをオンにして、残っている辺の数を数えてみましょう。',
        '残る行き止まり候補は S だけです。E からは3通り（A・B・C）あります。',
        'E→A と進むと、S へ戻るための手番がちょうど噛み合い、2手先の詰みに持ち込めます。'
      ],
      explanation: 'E→A を選ぶと、残りの偶奇が先手有利になり後手を S の行き止まりへ追い込めます。',
      en: {
        title: 'Eulerian Endgame',
        difficulty: 'Medium',
        prompt: 'Player 1 to move at E. The only possible dead end is S.',
        hints: [
          'Turn on “Dead-end candidates” and count the remaining edges.',
          'S is the only candidate. From E you have three exits: A, B, and C.',
          'Playing E→A aligns the parity around the remaining loop and forces the win in two player moves.'
        ],
        explanation: 'E→A leaves the remaining parity in your favor and traps Player 2 on the final edge.'
      }
    },
    {
      id: 'pz-rule-corridor',
      order: 6,
      title: '角のひと手',
      stageId: 'rule-original',
      difficulty: '中級',
      targetPlayerMoves: 1,
      prompt: '例題の図の終盤（現在地 T2・先手の番）です。1手で決められる道を探してください。',
      initialPath: ['S', 'T1', 'M1', 'S', 'B1', 'M1', 'M2', 'B1', 'B2', 'M2', 'M3', 'B2', 'B3', 'M3', 'T2'],
      solutionMoves: ['T3'],
      hints: [
        'T2 からは T1・M2・T3 の3方向が残っています。',
        'T3 は次数2の通り道です。入った人はもう1方向へ出るしかありません。',
        'T2→T3 と進むと、後手は T3→M3 しか指せず、そのまま M3 で行き止まりになります。'
      ],
      explanation: '角の T3 を通り道として使うと、後手を強制的に最後の M3 へ入れられます。',
      en: {
        title: 'Corner Corridor',
        difficulty: 'Medium',
        prompt: 'Endgame of the original example (Player 1 at T2). Find the winning line.',
        hints: [
          'From T2, three edges remain: toward T1, M2, and T3.',
          'T3 has degree 2, so entering it forces the next move straight out the other edge.',
          'Playing T2→T3 forces Player 2 to play T3→M3 directly into the dead end.'
        ],
        explanation: 'Using corner T3 as a forced corridor sends Player 2 straight into M3 with zero edges left.'
      }
    },
    {
      id: 'pz-rule-endgame',
      order: 7,
      title: '例題の寄せ',
      stageId: 'rule-original',
      difficulty: '応用',
      targetPlayerMoves: 2,
      prompt: '例題の図で残り7辺（現在地 B2・先手の番）。読み切って勝ちましょう。',
      initialPath: ['S', 'T1', 'M1', 'S', 'B1', 'M1', 'M2', 'T1', 'T2', 'M2', 'M3', 'B3', 'B2'],
      solutionMoves: ['M3'],
      hints: [
        '残り辺は7本です。「行き止まり候補」と「橋」レンズをヒントにしてみましょう。',
        'B2 からは B1・M2・M3 へ進めます。M3 の残りの本数に注目してください。',
        'B2→M3 と進むと、後手は M3 周辺の偶奇を崩せず、次の手番で詰みに追い込めます。'
      ],
      explanation: 'B2→M3 から入ることで、残りの右上角 T3 を使った強制手順が生まれます。',
      en: {
        title: 'Closing the Example',
        difficulty: 'Advanced',
        prompt: 'Seven edges left on the original example (Player 1 at B2). Play it out to win.',
        hints: [
          'Try turning on “Dead-end candidates” and “Bridges” to see how the remaining 7 edges split.',
          'From B2 you can go to B1, M2, or M3. Check how many unused edges remain at M3.',
          'Stepping B2→M3 sets up the parity around the top-right corner T3 to force the win.'
        ],
        explanation: 'Entering M3 from B2 sets up a forced sequence using the degree-2 corner T3.'
      }
    },
    {
      id: 'pz-strategic-deep',
      order: 8,
      title: '終盤の分岐',
      stageId: 'strategic-peak',
      difficulty: '応用',
      targetPlayerMoves: 4,
      prompt: '応用盤面の途中局面（現在地 E・先手の番）。最後まで指し切ってください。',
      initialPath: ['S', 'C', 'F', 'H', 'E'],
      solutionMoves: ['B'],
      hints: [
        '「次数・奇点」レンズで、残った奇点がいくつあるか確認してみましょう。',
        'E から選べる3つの道のうち、すぐ行き止まりになる辺を避けながら、相手の逃げ道を絞れる方向を探します。',
        'E→B と進むと、相手のどの応手に対しても残りの偶奇を先手がコントロールできます。'
      ],
      explanation: 'E→B で中央の要所を押さえ、相手の自由度を減らし続けるのが勝ち筋です。',
      en: {
        title: 'Midgame Fork',
        difficulty: 'Advanced',
        prompt: 'Midgame on the Strategic Board (Player 1 at E). Play through to the end.',
        hints: [
          'Check which odd vertices remain using “Degrees & odd”.',
          'Among the three exits from E, avoid immediate traps and look for the move that limits Player 2’s choices.',
          'Playing E→B keeps parity control against every reply.'
        ],
        explanation: 'E→B holds the central junction and keeps Player 2 from turning the parity.'
      }
    }
  ];

  GT.STAGES = STAGES;
  GT.PUZZLES = PUZZLES;
  GT.DEFAULT_STAGE_ID = 'rule-original';

  GT.getStageById = function (id) {
    for (var i = 0; i < STAGES.length; i++) {
      if (STAGES[i].id === id) return STAGES[i];
    }
    return STAGES[0];
  };

  GT.getPuzzleById = function (id) {
    for (var i = 0; i < PUZZLES.length; i++) {
      if (PUZZLES[i].id === id) return PUZZLES[i];
    }
    return PUZZLES[0];
  };

  GT.getPuzzleBoardDef = function (pz) {
    if (!pz) return STAGES[0];
    if (pz.graphDef) return pz.graphDef;
    return GT.getStageById(pz.stageId);
  };
})(window);
