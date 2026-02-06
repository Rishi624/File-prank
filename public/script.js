async function generateStructure() {
    const depthInput = document.getElementById('depth');
    const messageInput = document.getElementById('message');
    const btn = document.getElementById('genBtn');
    const resultDiv = document.getElementById('result');
    const loader = document.getElementById('loader');
    const qrContainer = document.getElementById('qrcode-container');

    let depth = parseInt(depthInput.value);
    if(depth > 100) depth = 100;
    if(depth < 1) depth = 1;
    depthInput.value = depth;

    btn.disabled = true;
    btn.innerText = "PROCESSING...";
    loader.classList.remove('hidden');
    resultDiv.classList.add('hidden');
    qrContainer.innerHTML = "";
    try {
        const response = await fetch('/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                depth: depthInput.value,
                message: messageInput.value
            })
        });

        const data = await response.json();

        if (data.success) {
            const downloadUrl = window.location.origin + data.downloadUrl;
            
            // Generate QR Code Locally
            new QRCode(qrContainer, {
                text: downloadUrl,
                width: 128,
                height: 128,
                colorDark : "#000000",
                colorLight : "#ffffff",
                correctLevel : QRCode.CorrectLevel.H
            });

            // Update Link
            document.getElementById('downloadLink').href = downloadUrl;
            
            resultDiv.classList.remove('hidden');
        } else {
            alert('Error: ' + data.error);
        }

    } catch (error) {
        console.error('Error:', error);
        alert('Connection failed.');
    } finally {
        btn.disabled = false;
        btn.innerText = "INITIALIZE GENERATION";
        loader.classList.add('hidden');
    }
}