RailsAdmin.config do |config|
  config.asset_source = :sprockets

  ### Popular gems integration

  ## == Devise ==
  config.authenticate_with do
    user = User.find_by(id: session[:user_id])
    redirect_to "/login" unless user&.admin?
  end
  config.current_user_method do
    User.find_by(id: session[:user_id])
  end

  ## == CancanCan ==
  # config.authorize_with :cancancan

  ## == Pundit ==
  # config.authorize_with :pundit

  ## == PaperTrail ==
  # config.audit_with :paper_trail, 'User', 'PaperTrail::Version' # PaperTrail >= 3.0.0

  ### More at https://github.com/railsadminteam/rails_admin/wiki/Base-configuration

  ## == Gravatar integration ==
  ## To disable Gravatar integration in Navigation Bar set to false
  # config.show_gravatar = true

  config.actions do
    dashboard                     # mandatory
    index                         # mandatory
    new
    export
    bulk_delete
    show
    edit
    delete
    show_in_app

    ## With an audit adapter, you can add:
    # history_index
    # history_show
  end

  config.model 'Trade' do
    list do
      field :id
      field :ticker
      field :direction
      field :quantity
      field :entry_price
      field :exit_price
      field :pnl
      field :opened_at
      field :closed_at
      field :broker
    end

    edit do
      field :ticker
      field :direction
      field :quantity
      field :entry_price
      field :exit_price
      field :fees
      field :opened_at
      field :closed_at
      field :broker
      field :notes
    end
  end

  config.model 'Goal' do
    list do
      field :id
      field :period_type
      field :target_pnl
      field :start_date
      field :end_date
    end

    edit do
      field :period_type
      field :target_pnl
      field :start_date
      field :end_date
    end
  end
end
