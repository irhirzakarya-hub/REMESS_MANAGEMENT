const fs = require('fs');
const path = require('path');

const arPath = path.join(__dirname, 'ar', 'translation.json');
const frPath = path.join(__dirname, 'fr', 'translation.json');
const enPath = path.join(__dirname, 'en', 'translation.json');

// Arabic
if (fs.existsSync(arPath)) {
    let ar = fs.readFileSync(arPath, 'utf8');
    ar = ar.replace(/"Bailleurs"/gi, '"الممولين"'); // assuming key might not be exact, better to replace values
    ar = ar.replace(/المستفيدين/g, 'الممولين');
    ar = ar.replace(/المستفيد/g, 'الممول');
    ar = ar.replace(/مستفيد/g, 'ممول');
    fs.writeFileSync(arPath, ar);
}

// French
if (fs.existsSync(frPath)) {
    let fr = fs.readFileSync(frPath, 'utf8');
    fr = fr.replace(/Bénéficiaires/g, 'Bailleurs de fonds');
    fr = fr.replace(/Bénéficiaire/g, 'Bailleur de fonds');
    fr = fr.replace(/bénéficiaires/g, 'bailleurs de fonds');
    fr = fr.replace(/bénéficiaire/g, 'bailleur de fonds');
    fs.writeFileSync(frPath, fr);
}

// English
if (fs.existsSync(enPath)) {
    let en = fs.readFileSync(enPath, 'utf8');
    en = en.replace(/Bailleurs/g, 'Funders');
    en = en.replace(/Beneficiary/g, 'Funder');
    en = en.replace(/Bailleurs/g, 'funders');
    en = en.replace(/beneficiary/g, 'funder');
    fs.writeFileSync(enPath, en);
}

console.log('Translations updated successfully.');
