# backend/config/routes.rb

Rails.application.routes.draw do
  # Health check (useful for Docker / load balancers)
  get "up" => "rails/health#show", as: :rails_health_check

  # Optional: simple root response so / doesn't 404 in dev
  root to: proc { [200, { "Content-Type" => "application/json" }, ['{"ok":true}']] }

  namespace :api do
    namespace :v1 do
      scope defaults: { format: :json } do
        # -----------------------
        # Auth (JWT)
        #
        # IMPORTANT:
        # Inside namespace :auth, controller paths should be "sessions#create"
        # NOT "auth/sessions#create" (that causes Api::V1::Auth::Auth::* resolution).
        # -----------------------
        namespace :auth do
          post   "signup", to: "registrations#create"
          post   "login",  to: "sessions#create"
          delete "logout", to: "sessions#destroy"
          get    "me",     to: "sessions#me"
        end

        # -----------------------
        # ATTOM proxy routes
        # FE calls:
        #   /api/v1/attom/property/expandedprofile?...params
        #   /api/v1/attom/transaction/allevents/detail?...params
        # -----------------------
        namespace :attom do
          get "property/*path",    to: "proxy#property"
          get "transaction/*path", to: "proxy#transaction"
        end

        # -----------------------
        # Properties
        # -----------------------
        resources :properties, only: [:show] do
          collection do
            get :search
          end
        end

        # Optional: handle CORS preflight if hitting Rails directly from browser
        match "*path", to: "application#preflight", via: :options
      end
    end
  end

  # devise_for :users  # keep disabled for API-only unless you explicitly need HTML routes
end
