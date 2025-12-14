Rails.application.routes.draw do
  # Health check (useful for Docker / load balancers)
  get "up" => "rails/health#show", as: :rails_health_check

  # Optional: simple root response so / doesn't 404 in dev
  # (Helps when you're sanity-checking the server in a browser)
  root to: proc { [200, { "Content-Type" => "application/json" }, ['{"ok":true}']] }

  # -----------------------
  # API (JSON) routes
  # -----------------------
  namespace :api do
    namespace :v1 do
      defaults format: :json do
        # ---- Auth (custom JSON controllers using Devise model helpers) ----
        namespace :auth do
          post   :signup, to: "registrations#create"
          post   :login,  to: "sessions#create"
          delete :logout, to: "sessions#destroy"
          get    :me,     to: "sessions#me"
        end

        # ---- Properties ----
        resources :properties, only: [:show] do
          collection do
            get :search
          end

          # FUTURE (lazy loading):
          # member do
          #   get :mortgage
          #   get :sales
          #   get :transactions
          # end
        end

        # Optional: handle CORS preflight if hitting Rails directly from browser
        # (Vite proxy usually makes this unnecessary in local dev.)
        match "*path", to: "application#preflight", via: :options
      end
    end
  end

  # -----------------------
  # Devise HTML routes
  # -----------------------
  # RECOMMENDED: disable in API-only apps to avoid confusion.
  # If you need them temporarily for manual testing, uncomment.
  # devise_for :users
end
