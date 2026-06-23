class CreateTrades < ActiveRecord::Migration[8.0]
  def change
    create_table :trades do |t|
      t.string :ticker, null: false
      t.string :direction, null: false
      t.decimal :quantity, precision: 12, scale: 4, null: false
      t.decimal :entry_price, precision: 12, scale: 4, null: false
      t.decimal :exit_price, precision: 12, scale: 4
      t.decimal :fees, precision: 10, scale: 2, default: 0, null: false
      t.decimal :pnl, precision: 12, scale: 2
      t.datetime :opened_at, null: false
      t.datetime :closed_at
      t.text :notes
      t.string :broker, default: "manual", null: false
      t.string :external_id

      t.timestamps
    end

    add_index :trades, [:ticker, :opened_at]
    add_index :trades, :closed_at
  end
end
