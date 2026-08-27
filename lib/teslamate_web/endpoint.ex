defmodule TeslaMateWeb.Endpoint do
  use Phoenix.Endpoint, otp_app: :teslamate

  @session_options [
    store: :cookie,
    key: "_teslamate_key",
    signing_salt: "yt5O3CAQ",
    same_site: "Strict"
  ]

  plug TeslaMateWeb.HealthCheck

  socket "/live", Phoenix.LiveView.Socket,
    websocket: [connect_info: [session: @session_options], transport_log: :debug]

  # Lazy-loaded chunks carry an esbuild content hash in their file name, so
  # they can be cached forever even though they are requested without ?vsn=.
  plug Plug.Static,
    at: "/assets/chunks",
    from: {:teslamate, "priv/static/assets/chunks"},
    encodings: [{"br", ".br"}, {"zstd", ".zst"}, {"gzip", ".gz"}],
    cache_control_for_etags: "public, max-age=31536000, immutable"

  plug Plug.Static,
    at: "/",
    from: :teslamate,
    encodings: [{"br", ".br"}, {"zstd", ".zst"}, {"gzip", ".gz"}],
    only: TeslaMateWeb.static_paths()

  # Code reloading can be explicitly enabled under the
  # :code_reloader configuration of your endpoint.
  if code_reloading? do
    socket "/phoenix/live_reload/socket", Phoenix.LiveReloader.Socket
    plug Phoenix.LiveReloader
    plug Phoenix.CodeReloader
    plug Phoenix.Ecto.CheckRepoStatus, otp_app: :teslamate
  end

  plug Plug.RequestId
  plug Plug.Logger

  plug Plug.Parsers,
    parsers: [:urlencoded, :multipart, :json],
    pass: ["*/*"],
    json_decoder: Phoenix.json_library()

  plug Plug.MethodOverride
  plug Plug.Head
  plug Plug.Session, @session_options
  plug TeslaMateWeb.Router
end
