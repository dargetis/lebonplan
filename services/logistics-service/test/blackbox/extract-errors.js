const fs = require('fs');
const path = require('path');

const reportFile = path.join(__dirname, 'reports', 'cucumber-report.json');

try {
  if (!fs.existsSync(reportFile)) {
    console.log('No cucumber report found at:', reportFile);
    process.exit(0);
  }

  const reportData = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
  
  let hasErrors = false;
  
  reportData.forEach(feature => {
    feature.elements?.forEach(scenario => {
      scenario.steps?.forEach(step => {
        if (step.result?.status === 'failed') {
          hasErrors = true;
          console.log(`❌ FAILED: ${feature.name} > ${scenario.name} > ${step.name}`);
          if (step.result.error_message) {
            console.log(`   Error: ${step.result.error_message}`);
          }
        }
      });
    });
  });

  if (!hasErrors) {
    console.log('✅ All tests passed!');
  }

} catch (error) {
  console.error('Error reading test report:', error.message);
  process.exit(1);
}