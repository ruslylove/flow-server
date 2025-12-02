-----

## 📦 Node-RED Flow Auto-Update Server

This project provides a robust Node.js/Express web server solution for managing and delivering flow updates to multiple Node-RED instances. It facilitates automatic flow deployment whenever a Node-RED system reboots, ensuring devices always run the latest approved configuration.

-----

## ⚙️ Features

  * **Version Control:** Uses a separate **`flowManifest.json`** file to track available flow versions.
  * **API Endpoints:** Provides dedicated endpoints for version checks, flow downloads, and deployment.
  * **Web UI for Upload:** Includes a dedicated **`/upload`** web page for browser-based file submission.
  * **Secure Upload:** Uses **`multer`** to securely handle file uploads, saving the new flow file and automatically updating the manifest.
  * **Auto-Update Ready:** Designed specifically to be polled by a simple **Inject/HTTP Request flow** within Node-RED.

-----

## 🚀 Getting Started

### 1\. Prerequisites

  * **Node.js & npm:** Installed on the server.
  * **Express & Multer:** Required npm packages.
  * **Firewall Access:** Port **4000** must be open for public access on your server (e.g., via `ufw` or cloud security groups).

### 2\. Installation

1.  **Initialize Project:**
    ```bash
    mkdir flow-server
    cd flow-server
    npm init -y
    ```
2.  **Install Dependencies:**
    ```bash
    npm install express multer
    ```
3.  **Create Directories & Files:**
    ```bash
    mkdir flows
    # Create server.js, flowManifest.json, and upload.html in the root directory.
    ```
      * **`flows/`**: This directory holds all your Node-RED flow JSON files.

### 3\. Running the Server

Start the server using Node:

```bash
node server.js
```

The server runs on **port 4000**.

-----

## 🔌 API Endpoints

The server exposes several endpoints for managing and retrieving flow versions. The base URL is `http://<ServerIP>:4000`.

| Method | Endpoint | Description | Usage |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/flow/version` | Returns the **latest available version** from the manifest. | Node-RED **initial check** on reboot. |
| `GET` | `/api/flow/latest` | Returns the **complete JSON content** of the latest flow file. | Node-RED download for **deployment**. |
| `GET` | `/api/flow/:version` | Returns the JSON content of a specific version (e.g., `/api/flow/1.0.1`). | Manual downloads or rollbacks. |
| `GET` | `/upload` | Serves the **HTML web form** for file uploads. | Browser-based file submission. |
| `POST` | `/api/flow/upload` | **Uploads a new flow file** and updates the manifest. Expects `multipart/form-data`. | Used by the Web UI or cURL to deploy a new version. |

-----

## 💾 Usage Instructions: Deploying Updates

You have two options for deploying a new flow file to the server:

### Option 1: Using the Web Upload Form (Browser)

1.  Navigate to the upload form in your browser: `http://<ServerIP>:4000/upload`
2.  Fill in the **Version Number** and **Release Notes**.
3.  Select the **Flow JSON File** and click **"Upload & Set as Latest"**.

### Option 2: Using cURL (Command Line)

This requires a `multipart/form-data` request. Ensure your new flow file (e.g., `flows_2.1.0.json`) is ready locally.

```bash
curl -X POST \
  http://localhost:4000/api/flow/upload \
  -F 'version=2.1.0' \
  -F 'notes=Minor update via command line' \
  -F 'flowFile=@flows_2.1.0.json' 
```

-----

## 🤖 Usage Instructions: Node-RED Auto-Update Flow

To implement the auto-update feature in your Node-RED instance, create a small flow triggered on startup. The key is configuring the **HTTP Request nodes** to point to your server's IP and port (e.g., `http://192.168.1.10:4000`).

1.  **Inject Node:** Set to **"Inject once after 0.1 seconds"** (on start).
2.  **HTTP Request (Check Version):** Target `/api/flow/version`.
3.  **Function Node (Compare):** Compares the received version with the locally stored version. If newer, it passes the message.
4.  **HTTP Request (Download Latest):** Target `/api/flow/latest`.
5.  **HTTP Request (Deploy Flow):** Targets the local Node-RED Admin API: `http://127.0.0.1:1880/flows`. **Crucially**, include the `Authorization: Bearer <YourAdminToken>` header if your Node-RED is secured.
