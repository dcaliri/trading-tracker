class GoalProgress
  attr_reader :goal, :actual_pnl

  def initialize(goal, actual_pnl)
    @goal = goal
    @actual_pnl = actual_pnl
  end

  def progress_percentage
    return 0.0 if goal.target_pnl.zero?

    [(actual_pnl / goal.target_pnl * 100).round(2), 100].min
  end

  def achieved?
    actual_pnl >= goal.target_pnl
  end

  def as_json
    {
      goal_id: goal.id,
      period_type: goal.period_type,
      target_pnl: goal.target_pnl.to_f,
      actual_pnl: actual_pnl,
      progress_percentage: progress_percentage,
      achieved: achieved?
    }
  end
end
