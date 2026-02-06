export const reportToConsole = (results, summary) => {
  for (const result of results) {
    console.log("\n==============================");
    console.log(`Evaluator: ${result.evaluator}`);
    console.log("==============================");
    console.log(result.text || "No text response returned.");
  }

  if (summary) {
    console.log("\n==============================");
    console.log("Consensus Summary");
    console.log("==============================");
    console.log(
      `Average Score: ${summary.averageScore.toFixed(2)} / ${summary.averageMax.toFixed(2)}`
    );
  }
};
