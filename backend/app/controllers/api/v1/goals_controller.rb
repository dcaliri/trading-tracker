class Api::V1::GoalsController < Api::V1::BaseController
  before_action :set_goal, only: %i[show update destroy]

  def index
    goals = Goal.all.order(start_date: :desc)
    render json: goals.map { |g| GoalSerializer.new(g).as_json }
  end

  def show
    render json: GoalSerializer.new(@goal).as_json
  end

  def create
    goal = Goal.new(goal_params)

    if goal.save
      ActionCable.server.broadcast "dashboard", DashboardService.new.pnls
      render json: GoalSerializer.new(goal).as_json, status: :created
    else
      render json: { errors: goal.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def update
    if @goal.update(goal_params)
      ActionCable.server.broadcast "dashboard", DashboardService.new.pnls
      render json: GoalSerializer.new(@goal).as_json
    else
      render json: { errors: @goal.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def destroy
    @goal.destroy
    ActionCable.server.broadcast "dashboard", DashboardService.new.pnls
    head :no_content
  end

  private

  def set_goal
    @goal = Goal.find(params[:id])
  end

  def goal_params
    params.require(:goal).permit(:period_type, :target_pnl, :start_date, :end_date)
  end
end
