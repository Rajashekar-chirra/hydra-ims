module.exports = {
  apps: [
    {
      name: "hydra-api",
      script: "./artifacts/api-server/dist/index.mjs",
      cwd: "/var/www/hydra-ims/app",
      instances: 1,
      exec_mode: "fork",
      watch: false,
      max_memory_restart: "512M",
      error_file: "/var/log/hydra-ims/api-error.log",
      out_file: "/var/log/hydra-ims/api-out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
      restart_delay: 3000,
      env: {
        NODE_ENV: "production",
        PORT: "3000",
        DATABASE_URL: "postgresql://hydra_app:Hydra2024Secure@localhost:5432/hydra_inventory",
        JWT_SECRET: "bc84baf003b099643ff03bb9c222fbd93ec073e9e0d79f4cf03c4a634d53258b5e6f5c91d14a533c4792350b9d4e6375c5f67a254c8909b3a9220ad10e19697b",
        CORS_ORIGIN: "*",
      },
    },
  ],
};
