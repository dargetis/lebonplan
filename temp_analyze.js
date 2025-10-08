const fs = require('fs');
const { exec } = require('child_process');

exec('curl -s http://localhost:3004/docs-json', (error, stdout, stderr) => {
  if (error) {
    console.error('Error:', error);
    return;
  }

  const data = JSON.parse(stdout);
  const endpoint = data.paths['/carts/items']['post'];
  const schemas = data.components.schemas;

  console.log('=== CartController_addToCart (/carts/items POST) - Testing V2 decorators ===\n');
  console.log('🔍 Testing endpoint with multiple status codes using new decorator system\n');

  Object.entries(endpoint.responses).forEach(([status, response]) => {
    console.log(`${status}: ${response.description}`);
    
    if (response.content && response.content['application/json']) {
      const schema = response.content['application/json'].schema;
      
      if (schema['$ref']) {
        // Old approach: Referenced schema
        const schemaName = schema['$ref'].split('/').pop();
        console.log(`  Schema: ${schemaName} (Referenced)`);
        
        if (schemas[schemaName] && schemas[schemaName].properties) {
          const example = {};
          Object.entries(schemas[schemaName].properties).forEach(([prop, def]) => {
            if (def.example !== undefined) {
              example[prop] = def.example;
            }
          });
          
          console.log('  Example Value:');
          console.log('   ', JSON.stringify(example, null, 2));
        }
      } else if (schema.type === 'object') {
        // New approach V2: Inline schema
        console.log(`  Schema: Inline JSON Schema ✨`);
        
        if (schema.example) {
          console.log('  Example Value:');
          console.log('   ', JSON.stringify(schema.example, null, 2));
        } else if (schema.properties) {
          // Generate example from properties
          const example = {};
          Object.entries(schema.properties).forEach(([prop, def]) => {
            if (def.example !== undefined) {
              example[prop] = def.example;
            }
          });
          
          if (Object.keys(example).length > 0) {
            console.log('  Example Value (from properties):');
            console.log('   ', JSON.stringify(example, null, 2));
          }
        }
      }
    } else {
      console.log('  No content/schema defined');
    }
    console.log();
  });

  // Analysis summary
  console.log('📊 ANALYSIS:');
  const statusCodes = Object.keys(endpoint.responses);
  const status400Count = statusCodes.filter(s => s === '400').length;
  
  console.log(`- Total status codes: ${statusCodes.length}`);
  console.log(`- Status codes: [${statusCodes.join(', ')}]`);
  
  if (status400Count > 1) {
    console.log(`⚠️  WARNING: Multiple 400 status codes detected (${status400Count})`);
    console.log('   This may cause confusion in Swagger documentation');
  }
  
  console.log(`- Total schemas generated: ${Object.keys(schemas).length}`);
  console.log('- Schema verbosity: Each error type gets its own schema class');
});