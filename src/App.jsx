import React, { useEffect, useState } from "react";
import SockJS from "sockjs-client";
import { over } from "stompjs";
import './App.css';

let stompClient = null;

export default function App() {
  const [packageId, setPackageId] = useState("");
  const [packageDetails, setPackageDetails] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [warehouseStatus, setWarehouseStatus] = useState("");
  const [driverStatus, setDriverStatus] = useState("");
  const [warehouseRemarks, setWarehouseRemarks] = useState("");
  const [driverRemarks, setDriverRemarks] = useState("");

  // Fetch package details
  useEffect(() => {
    if (!packageId) return;
    fetch(`http://localhost:8083/wms/v1/get/${packageId}`)
      .then(res => res.json())
      .then(data => {
        setPackageDetails(data.deliveryPackageDTO);
        setUpdates([]);
      })
      .catch(err => console.error(err));
  }, [packageId]);

  // WebSocket for real-time updates
  useEffect(() => {
    if (!packageId) return;
    const socket = new SockJS("http://localhost:8084/ws");
    stompClient = over(socket);
    stompClient.connect({}, () => {
      stompClient.subscribe("/topic/package-updates", (msg) => {
        if (msg.body) {
          const updatedPkg = JSON.parse(msg.body);
          if (updatedPkg.packageId === String(packageId)) {
            setPackageDetails(updatedPkg);
            setUpdates(prev => [...prev, updatedPkg]);
          }
        }
      });
    });
    return () => stompClient?.disconnect();
  }, [packageId]);

  const handleWarehouseUpdate = () => {
    if (!warehouseStatus) return alert("Select warehouse status");
    fetch(`http://localhost:8083/wms/v1/updatePackageState`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderid: packageId, state: warehouseStatus, remarks: warehouseRemarks }),
    }).then(() => {
      setWarehouseRemarks("");
      setWarehouseStatus("");
    });
  };

  const handleDriverUpdate = () => {
    if (!driverStatus) return alert("Select driver status");
    fetch(`http://localhost:8083/wms/v1/updatePackageState`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderid: packageId, state: driverStatus, remarks: driverRemarks }),
    }).then(() => {
      setDriverRemarks("");
      setDriverStatus("");
    });
  };

  return (
    <div className="container-layout">
      <div className="left-panel">
        <h2>Package Tracker</h2>
        <input
          type="text"
          value={packageId}
          onChange={(e) => setPackageId(e.target.value)}
          placeholder="Enter Package ID"
          className="input-field"
        />
        {packageDetails && (
          <div className="package-card">
            <h3>Package Details</h3>
            <p><strong>Package ID:</strong> {packageDetails.packageId}</p>
            <p><strong>Status:</strong> {packageDetails.status}</p>
            <p><strong>Remarks:</strong> {packageDetails.remarks}</p>
            <p><strong>Created At:</strong> {packageDetails.createdAt}</p>
            <p><strong>Updated At:</strong> {packageDetails.updatedAt}</p>
          </div>
        )}
        <h3>Real-Time Updates</h3>
        <ul className="updates-list">
          {updates.map((pkg, idx) => (
            <li key={idx}>
              <span>{pkg.updatedAt} - {pkg.status}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="right-panel">
        <div className="update-card">
          <h3>Warehouse Manager</h3>
          <select value={warehouseStatus} onChange={(e) => setWarehouseStatus(e.target.value)}>
            <option value="">Select Status</option>
            <option value="NOT_RECEIVED">Not Received</option>
            <option value="IN_WAREHOUSE">Received</option>
            <option value="LOADED">Loaded</option>
          </select>
          <input
            type="text"
            placeholder="Enter remarks"
            value={warehouseRemarks}
            onChange={(e) => setWarehouseRemarks(e.target.value)}
          />
          <button onClick={handleWarehouseUpdate} className="update-btn">Update</button>
        </div>

        <div className="update-card">
          <h3>Driver</h3>
          <select value={driverStatus} onChange={(e) => setDriverStatus(e.target.value)}>
            <option value="">Select Status</option>
            <option value="DELIVERED">Delivered</option>
            <option value="NOT_DELIVERED">Not Delivered</option>
          </select>
          <input
            type="text"
            placeholder="Enter remarks"
            value={driverRemarks}
            onChange={(e) => setDriverRemarks(e.target.value)}
          />
          <button onClick={handleDriverUpdate} className="update-btn">Update</button>
        </div>
      </div>
    </div>
  );
}