async function main() {
  console.log('No default escrow seed data configured.');
}

main().catch((error) => {
  console.error('Escrow seed failed:', error);
  process.exit(1);
});
