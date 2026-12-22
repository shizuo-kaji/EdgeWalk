**English** | [日本語](README.ja.md)

# Edge Walk

A two-player trail game on graphs for exploring graph theory through play.

> ### ▶ [Play Edge Walk (GitHub Pages)](https://shizuo-kaji.github.io/EdgeWalk/?lang=en)

<p align="center">
  <img src="assets/figure-en.svg" alt="Original example graph with vertex degrees and degree-parity schematic" width="760">
</p>

## Rules

- Starting from ★, two players take turns moving a single token along one unused edge.
- Every edge crossed is marked and can never be used again.
- The player who moves into a dead end loses. (Settings also offer the normal-play variant, where the player with no legal move loses.)

## Mathematical Background

### Degree parity and Eulerian trails

Each time the token enters and leaves an intermediate vertex, that vertex loses **2** unused edges. Its degree parity therefore never flips on pass-through visits:

- A vertex of **even** remaining degree can never trap a player (entering drops it to an odd number ≥ 1, leaving an exit).
- A vertex other than the starting point can become a dead end only if it has **odd** remaining degree.
- For the starting vertex itself, leaving on the first move immediately drops its degree by 1—so on an **Eulerian graph** (where every vertex starts with even degree), the starting vertex `S` becomes the only possible dead end.

In the 19-edge example shown above, only `S` (degree 3) and `M3` (degree 5) are odd. Every trail must therefore terminate at `M3`.

### Handshaking Lemma

Because every edge has two endpoints, the sum of all vertex degrees equals twice the number of edges:

$$\sum_{v \in V} \deg(v) = 2|E|$$

Consequently, the number of odd-degree vertices is always even. When a graph has four or more odd vertices, choosing which odd vertex ends the game becomes part of the strategy.

### Bipartite graphs

If a graph is **bipartite**, its vertices partition into two color classes with every edge running between them. Player 1 and Player 2 therefore strictly alternate between the two classes. When all vertices in Player 2's class have even degree after move 1, Player 2 can always escape—winning under the dead-end-loses rule regardless of which moves they choose.

### Bridges and odd cycles

A **bridge** (cut-edge) connects two parts of a graph with no alternate route back. Crossing a bridge is irreversible, so timing the entry into an odd cycle on the far side decides who is forced to take the final edge.

## License

Released under the [MIT License](LICENSE).

## Acknowledgments

Developed with assistance from Google Gemini (Antigravity).
