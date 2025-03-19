<script>
    // Simple data for demonstration
    let deviceStatus = 'Online';
    let temperature = 24.5;
    let humidity = 48;
    let memoryUsage = 32;
  </script>
  
  <svelte:head>
    <title>Home - ESP32 Dashboard</title>
  </svelte:head>
  
  <div class="row mb-4">
    <div class="col-12">
      <div class="card">
        <div class="card-header">
          <h2>ESP32 Dashboard</h2>
        </div>
        <div class="card-body">
          <h5 class="card-title">Welcome to your ESP32 Dashboard</h5>
          <p class="card-text">This is a simple dashboard for monitoring and controlling your ESP32 device.</p>
          <div class="alert alert-info">
            System Status: <strong>{deviceStatus}</strong>
          </div>
        </div>
      </div>
    </div>
  </div>
  
  <div class="row">
    <div class="col-md-6 mb-4">
      <div class="card h-100">
        <div class="card-header">Device Metrics</div>
        <div class="card-body">
          <ul class="list-group">
            <li class="list-group-item d-flex justify-content-between align-items-center">
              Temperature
              <span class="badge bg-primary rounded-pill">{temperature}°C</span>
            </li>
            <li class="list-group-item d-flex justify-content-between align-items-center">
              Humidity
              <span class="badge bg-primary rounded-pill">{humidity}%</span>
            </li>
            <li class="list-group-item d-flex justify-content-between align-items-center">
              Memory Usage
              <span class="badge bg-success rounded-pill">{memoryUsage}%</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
    
    <div class="col-md-6 mb-4">
      <div class="card h-100">
        <div class="card-header">Quick Actions</div>
        <div class="card-body">
          <div class="d-grid gap-2">
            <button class="btn btn-primary">Refresh Data</button>
            <button class="btn btn-success">Toggle LED</button>
            <button class="btn btn-warning">Restart Device</button>
          </div>
        </div>
      </div>
    </div>
  </div>