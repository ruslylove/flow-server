## 📦 Node-RED Flow Auto-Update Server

This project provides a robust Node.js/Express web server solution for managing and delivering flow updates to multiple Node-RED instances. It facilitates automatic flow deployment whenever a Node-RED system reboots, ensuring devices always run the latest approved configuration.

-----

## ⚙️ Features

  * **Version Control:** Uses a separate `flowManifest.json` file to track available flow versions.
  * **API Endpoints:** Provides dedicated endpoints for version checks, flow downloads, and secure file uploads.
  * **Auto-Update Ready:** Designed specifically to be polled by a simple **Inject/HTTP Request flow** within Node-RED.
  * **File Upload Utility:** Allows easy deployment of new flow files and automatic manifest updates via a simple HTTP POST request.

-----

## 🚀 Getting Started

### 1\. Prerequisites

  * **Node.js & npm:** Installed on the server.
  * **Express & Multer:** Required npm packages.

### 2\. Installation

1.  **Clone or Create:** Set up the project directory:
    ```bash
    mkdir flow-server
    cd flow-server
    npm init -y
    ```
2.  **Install Dependencies:**
    ```bash
    npm install express multer
    ```
3.  **Create Directories:**
    ```bash
    mkdir flows
    ```
4.  **Configuration Files:** Place the provided `server.js` and `flowManifest.json` files in the root directory.
      * **`flows/`**: This directory holds all your Node-RED flow JSON files (e.g., `flows_1.0.0.json`).

### 3\. Running the Server

Start the server using Node:

```bash
node server.js
```

The server will typically run on **port 4000** (or whichever port you configured).

-----

## 🔌 API Endpoints

The server exposes several endpoints for managing and retrieving flow versions.

| Method | Endpoint | Description | Usage in Node-RED |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/flow/version` | Returns the **latest available version** from the manifest. | Used for **initial check** on reboot. |
| `GET` | `/api/flow/latest` | Returns the **complete JSON content** of the latest flow file. | Used to **download** the new flow configuration. |
| `GET` | `/api/flow/:version` | Returns the JSON content of a specific version (e.g., `/api/flow/1.0.1`). | Used for manual downloads or rollbacks. |
| `POST` | `/api/flow/upload` | **Uploads a new flow file** to the `/flows` directory and automatically updates the manifest. | Used by developers to **deploy** a new version. |

-----

## 💾 Usage Instructions: Updating the Server

Use the `/api/flow/upload` endpoint to add a new version to the server. This is a **`multipart/form-data`** request.

### Example using cURL:

1.  Ensure your new flow file (e.g., `flows_2.1.0.json`) is ready locally.
2.  Execute the upload command:

<!-- end list -->

```bash
# This command uploads flows_2.1.0.json, names the version 2.1.0, 
# and saves it in the server's 'flows' directory.
curl -X POST \
  http://localhost:4000/api/flow/upload \
  -F 'version=2.1.0' \
  -F 'notes=Latest bug fixes' \
  -F 'flowFile=@flows_2.1.0.json' 
```

-----

## 🤖 Usage Instructions: Node-RED Auto-Update Flow

To implement the auto-update feature in your Node-RED instance, create a small flow triggered on startup:

1.  **Inject Node:** Configure to **"Inject once after 0.1 seconds"** (on start).
2.  **HTTP Request (Check Version):**
      * **Method:** `GET`
      * **URL:** `http://<ServerIP>:4000/api/flow/version`
3.  **Function Node (Compare):** Compares the received version (`msg.payload.latest`) with the locally stored current version. If newer, it passes the message; otherwise, it stops the flow (`return null;`).
4.  **HTTP Request (Download Latest):**
      * **Method:** `GET`
      * **URL:** `http://<ServerIP>:4000/api/flow/latest`
5.  **HTTP Request (Deploy Flow):**
      * **Method:** `POST`
      * **URL:** `http://127.0.0.1:1880/flows` (Your Node-RED Admin API)
      * **Payload:** `msg.payload` (The new flow JSON downloaded in the previous step)
      * **Headers:** Include `Authorization: Bearer <YourAdminToken>` if security is enabled.

This flow runs on boot, checks the server, and if an update is detected, it self-deploys the new configuration.
