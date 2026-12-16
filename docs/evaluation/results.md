# Frozen grading results

Model `grading-cpu-v3-5442a3f8-6fa536` matched **14/21** expected labels (66.7%).
These are raw classifier decisions before uncertainty handling on a balanced subset of the standard test split. [Protocol and attribution](README.md)

| Expected / predicted | Incorrect | Partial | Correct |
|---|---:|---:|---:|
| incorrect | 4 | 2 | 1 |
| partial | 3 | 4 | 0 |
| correct | 1 | 0 | 6 |

| Case | Source | Expected | Predicted | Result |
|---|---|---|---|---|
| EL-01 | beetle | incorrect | incorrect | Pass |
| EL-02 | beetle | incorrect | partial | Fail |
| EL-03 | beetle | partial | partial | Pass |
| EL-04 | beetle | partial | incorrect | Fail |
| EL-05 | beetle | correct | correct | Pass |
| EL-06 | beetle | correct | correct | Pass |
| EL-07 | beetle | correct | incorrect | Fail |
| EL-08 | sciEntsBank | incorrect | correct | Fail |
| EL-09 | sciEntsBank | incorrect | incorrect | Pass |
| EL-10 | sciEntsBank | incorrect | incorrect | Pass |
| EL-11 | sciEntsBank | incorrect | incorrect | Pass |
| EL-12 | sciEntsBank | incorrect | partial | Fail |
| EL-13 | sciEntsBank | partial | incorrect | Fail |
| EL-14 | sciEntsBank | partial | partial | Pass |
| EL-15 | sciEntsBank | partial | partial | Pass |
| EL-16 | sciEntsBank | partial | incorrect | Fail |
| EL-17 | sciEntsBank | partial | partial | Pass |
| EL-18 | sciEntsBank | correct | correct | Pass |
| EL-19 | sciEntsBank | correct | correct | Pass |
| EL-20 | sciEntsBank | correct | correct | Pass |
| EL-21 | sciEntsBank | correct | correct | Pass |
