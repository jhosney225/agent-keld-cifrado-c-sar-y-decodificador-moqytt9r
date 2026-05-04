
```javascript
import Anthropic from "@anthropic-ai/sdk";
import * as readline from "readline";

const client = new Anthropic();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

// Caesar cipher implementation
function caesarCipher(text, shift) {
  return text
    .split("")
    .map((char) => {
      if (char.match(/[a-z]/i)) {
        const code = char.charCodeAt(0);
        const isUpperCase = code >= 65 && code <= 90;
        const base = isUpperCase ? 65 : 97;
        const offset = (code - base + shift) % 26;
        return String.fromCharCode(base + (offset < 0 ? offset + 26 : offset));
      }
      return char;
    })
    .join("");
}

// Brute force decryption - try all 26 shifts
function bruteForceDecrypt(encryptedText) {
  const results = [];
  for (let shift = 0; shift < 26; shift++) {
    const decrypted = caesarCipher(encryptedText, shift);
    results.push({
      shift,
      text: decrypted,
    });
  }
  return results;
}

async function analyzeWithClaude(text) {
  const message = await client.messages.create({
    model: "claude-3-5-sonnet-20241022",
    max_tokens: 1024,
    messages: [
      {
        role: "user",
        content: `Analyze this text and determine if it looks like meaningful English. If it appears to be valid English text, respond with "VALID" followed by a brief description. If it appears to be gibberish, respond with "GIBBERISH". Text to analyze: "${text}"`,
      },
    ],
  });

  const response = message.content[0];
  if (response.type === "text") {
    return response.text;
  }
  return "GIBBERISH";
}

async function smartDecrypt(encryptedText) {
  console.log("\n🔐 Smart Caesar Cipher Decryptor");
  console.log("================================\n");
  console.log(`Encrypted text: "${encryptedText}"\n`);
  console.log("Analyzing all possible decryptions with Claude...\n");

  const results = bruteForceDecrypt(encryptedText);

  for (const result of results) {
    const analysis = await analyzeWithClaude(result.text);
    const isValid = analysis.includes("VALID");

    if (isValid) {
      console.log(`✅ Shift ${result.shift}: "${result.text}"`);
      console.log(`   Analysis: ${analysis}\n`);
      return {
        shift: result.shift,
        text: result.text,
        analysis: analysis,
      };
    }
  }

  console.log(
    "⚠️  No valid English text found. Showing all possibilities:\n"
  );
  results.forEach((result) => {
    console.log(`Shift ${result.shift}: "${result.text}"`);
  });

  return null;
}

async function encryptText(plainText, shift) {
  console.log("\n🔒 Caesar Cipher Encryptor");
  console.log("===========================\n");
  console.log(`Original text: "${plainText}"`);
  console.log(`Shift value: ${shift}\n`);

  const encrypted = caesarCipher(plainText, shift);
  console.log(`Encrypted text: "${encrypted}"\n`);

  return encrypted;
}

async function main() {
  console.log("╔════════════════════════════════════════╗");
  console.log("║  Caesar Cipher & Decryptor with Claude ║");
  console.log("╚════════════════════════════════════════╝\n");

  let continueApp = true;

  while (continueApp) {
    console.log("Choose an option:");
    console.log("1. Encrypt text (Caesar cipher)");
    console.log("2. Decrypt text (with Claude analysis)");
    console.log("3. Exit");

    const choice = await question("\nEnter your choice (1-3): ");

    if (choice === "1") {
      const plainText = await question("Enter text to encrypt: ");
      const shiftStr = await question("Enter shift value (0-25): ");
      const shift = parseInt(shiftStr);

      if (isNaN(shift) || shift < 0 || shift > 25) {
        console.log("❌ Invalid shift value. Please enter a number between 0-25.");
        continue;
      }

      await encryptText(plainText, shift);

      const another = await question("Encrypt another text? (yes/no): ");
      if (another.toLowerCase() !== "yes" && another.toLowerCase() !== "y") {
        continueApp = false;
      }
    } else if (choice === "2") {
      const encryptedText = await question("Enter text to decrypt: ");

      const result = await smartDecrypt(encryptedText);

      if (result) {
        console.log(`🎉 Successfully decrypted!`);
        console.log(`   Original shift: ${result.shift}`);
        console.log(`   Decrypted text: "${result.text}"\n`);
      }

      const another = await question("Decrypt another text? (yes/no): ");
      if (another.toLowerCase() !== "yes" && another.toLowerCase() !== "y") {
        continueApp = false;
      }
    } else if (choice === "3") {
      continueApp = false;
    } else {
      console.log("❌ Invalid choice. Please select 1, 2, or 3.\n");
    }