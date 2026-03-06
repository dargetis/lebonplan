async function main() {
  console.log('No default notifications seed data configured.');
}

main().catch((error) => {
  console.error('Notifications seed failed:', error);
  process.exit(1);
});
