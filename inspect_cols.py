import pandas as pd
df = pd.read_csv('ames.csv')
df.columns = [col.replace('_', '').replace(' ', '').lower() for col in df.columns]
print("Columns list (first 20):", df.columns.tolist()[:20])
for col in ['overallqual', 'overallcond', 'saleprice', 'kitchenqual']:
    if col in df.columns:
        print(f"\n--- Column: {col} ---")
        print("Data Type:", df[col].dtype)
        print("Unique Values:", df[col].unique()[:10])
