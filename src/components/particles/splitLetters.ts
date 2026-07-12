// Just a quick script to inject into FooterCanvas to test the splitting logic
export function splitLetters(pts: {x:number, y:number, z:number}[]) {
  pts.sort((a, b) => a.x - b.x);
  const gaps: {index: number, gap: number}[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    gaps.push({ index: i, gap: pts[i+1].x - pts[i].x });
  }
  gaps.sort((a, b) => b.gap - a.gap);
  // Get top 4 gaps
  const topGaps = gaps.slice(0, 4).map(g => g.index).sort((a, b) => a - b);
  
  const clusters = [];
  let start = 0;
  for (const gapIndex of topGaps) {
    clusters.push(pts.slice(start, gapIndex + 1));
    start = gapIndex + 1;
  }
  clusters.push(pts.slice(start));
  return clusters;
}
