Rails.application.routes.draw do
  mount RailsAdmin::Engine => '/admin', as: 'rails_admin'
  get "up" => "rails/health#show", as: :rails_health_check

  get "login", to: "sessions#new"
  post "login", to: "sessions#create"
  delete "logout", to: "sessions#destroy"

  namespace :api do
    namespace :v1 do
      resources :sessions, only: [:create, :destroy, :show]
      resources :trades, only: %i[index show create update destroy] do
        post :close, on: :member
      end
      get "open_positions", to: "open_positions#index"
      resources :goals, only: %i[index show create update destroy]
      get "dashboard/pnls", to: "dashboard#pnls"
      get "dashboard/equity_curve", to: "dashboard#equity_curve"
      get "dashboard/by_symbol", to: "dashboard#by_symbol"
      get "dashboard/close_all_pnl", to: "dashboard#close_all_pnl"
      get "dashboard/daily_breakdown", to: "dashboard#daily_breakdown"
      get "stocks/quotes", to: "stocks#quotes"
    end
  end

  mount ActionCable.server => "/cable"
  get "docs", to: redirect("/docs/index.html")
end
