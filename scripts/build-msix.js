import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const MAKEAPPX = 'C:\\Program Files (x86)\\Windows Kits\\10\\bin\\10.0.26100.0\\x64\\makeappx.exe';
const SIGNTOOL = 'C:\\Program Files (x86)\\Windows Kits\\10\\bin\\10.0.26100.0\\x64\\signtool.exe';
const PFX_PATH = path.join(rootDir, 'build', 'SkillDock.pfx');
const PFX_PASS = 'SkillDock2026!';
const OUT_DIR = path.join(rootDir, 'dist-electron');
const UNPACKED_DIR = path.join(OUT_DIR, 'win-unpacked');
const STAGE_DIR = path.join(OUT_DIR, '__msix_stage');
const MSIX_PATH = path.join(OUT_DIR, 'SkillDock_1.3.0_x64.msix');
const APPX_PATH = path.join(OUT_DIR, 'SkillDock_1.3.0_x64.appx');
const ASSETS_DIR = path.join(rootDir, 'electron', 'appx');

console.log('======================================================');
console.log('   SkillDock — Signed MSIX Package Builder');
console.log('======================================================\n');

// 1. Verify unpacked app exists
if (!fs.existsSync(UNPACKED_DIR) || !fs.existsSync(path.join(UNPACKED_DIR, 'SkillDock.exe'))) {
  console.log('[Step 1] Building unpacked production distribution...');
  execSync('npm run dist:dir', { cwd: rootDir, stdio: 'inherit' });
} else {
  console.log('[Step 1] Production unpacked distribution found at:', UNPACKED_DIR);
}

// 2. Sign SkillDock.exe inside unpacked directory
console.log('\n[Step 2] Signing SkillDock.exe with SHA256...');
try {
  execSync(`"${SIGNTOOL}" sign /fd SHA256 /a /f "${PFX_PATH}" /p "${PFX_PASS}" "${path.join(UNPACKED_DIR, 'SkillDock.exe')}"`, { stdio: 'inherit' });
} catch (err) {
  console.warn('SkillDock.exe signing warning (continuing):', err.message);
}

// 3. Prepare Stage Directory & AppxManifest.xml
console.log('\n[Step 3] Preparing stage directory and AppxManifest.xml...');
fs.mkdirSync(STAGE_DIR, { recursive: true });

const manifestContent = `<?xml version="1.0" encoding="utf-8"?>
<Package
   xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
   xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
   xmlns:desktop="http://schemas.microsoft.com/appx/manifest/desktop/windows10"
   xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
   IgnorableNamespaces="uap desktop rescap">
  <Identity Name="DeadLight007.SkillDock"
    ProcessorArchitecture="x64"
    Publisher="CN=02B20289-EED5-41D6-B2AE-9F00191A88BA"
    Version="1.3.0.0" />
  <Properties>
    <DisplayName>SkillDock</DisplayName>
    <PublisherDisplayName>DeadLight007</PublisherDisplayName>
    <Description>SkillDock — Universal AI Skill Manager and Deployment Hub with 3D Canvas</Description>
    <Logo>assets\\StoreLogo.png</Logo>
  </Properties>
  <Resources>
    <Resource Language="en-US" />
  </Resources>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.17763.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>
  <Capabilities>
    <rescap:Capability Name="runFullTrust"/>
  </Capabilities>
  <Applications>
    <Application Id="SkillDock" Executable="app\\SkillDock.exe" EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements
       BackgroundColor="#0b0f17"
       DisplayName="SkillDock"
       Square150x150Logo="assets\\Square150x150Logo.png"
       Square44x44Logo="assets\\Square44x44Logo.png"
       Description="SkillDock — Universal AI Skill Manager and Deployment Hub with 3D Canvas">
        <uap:DefaultTile Wide310x150Logo="assets\\Wide310x150Logo.png" />
      </uap:VisualElements>
    </Application>
  </Applications>
</Package>`;

const manifestPath = path.join(STAGE_DIR, 'AppxManifest.xml');
fs.writeFileSync(manifestPath, manifestContent, 'utf8');

// 4. Generate Mapping File
console.log('\n[Step 4] Generating MakeAppx mapping list...');
const mappingLines = ['[Files]'];
mappingLines.push(`"${manifestPath}" "AppxManifest.xml"`);

// Add Appx Icons
const assetFiles = ['StoreLogo.png', 'Square44x44Logo.png', 'Square150x150Logo.png', 'Wide310x150Logo.png'];
for (const a of assetFiles) {
  const assetSource = path.join(ASSETS_DIR, a);
  if (fs.existsSync(assetSource)) {
    mappingLines.push(`"${assetSource}" "assets\\${a}"`);
  }
}

// Add all unpacked files
function walkDir(currentDir, relativePrefix = '') {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    const relPath = relativePrefix ? path.join(relativePrefix, entry.name) : entry.name;
    if (entry.isDirectory()) {
      walkDir(fullPath, relPath);
    } else {
      mappingLines.push(`"${fullPath}" "app\\${relPath}"`);
    }
  }
}

walkDir(UNPACKED_DIR);
const mappingPath = path.join(STAGE_DIR, 'mapping.txt');
fs.writeFileSync(mappingPath, mappingLines.join('\r\n'), 'utf8');
console.log(`Mapped ${mappingLines.length - 1} entries.`);

// 5. Build MSIX package with makeappx.exe
console.log('\n[Step 5] Compiling MSIX container with MakeAppx...');
if (fs.existsSync(MSIX_PATH)) {
  fs.unlinkSync(MSIX_PATH);
}
execSync(`"${MAKEAPPX}" pack /o /f "${mappingPath}" /p "${MSIX_PATH}"`, { stdio: 'inherit' });
console.log('MakeAppx completed successfully!');

// 6. Digitally Sign the MSIX package
console.log('\n[Step 6] Digitally signing MSIX with Windows 11 SDK Signtool (SHA256)...');
execSync(`"${SIGNTOOL}" sign /fd SHA256 /a /f "${PFX_PATH}" /p "${PFX_PASS}" "${MSIX_PATH}"`, { stdio: 'inherit' });

// 7. Duplicate as .appx for full compatibility
console.log('\n[Step 7] Exporting .appx compatible duplicate...');
fs.copyFileSync(MSIX_PATH, APPX_PATH);

// 8. Output Summary
const stats = fs.statSync(MSIX_PATH);
console.log('\n======================================================');
console.log('✅ SIGNED MSIX PACKAGE CREATED SUCCESSFULLY!');
console.log('======================================================');
console.log(`📦 MSIX Package: ${MSIX_PATH}`);
console.log(`📦 APPX Package: ${APPX_PATH}`);
console.log(`📏 Package Size: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);
console.log(`🔒 Digital Signature: SHA256 (CN=02B20289-EED5-41D6-B2AE-9F00191A88BA)`);
console.log(`🔑 Certificate: ${PFX_PATH}`);
console.log('======================================================\n');
