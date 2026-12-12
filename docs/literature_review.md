# Literature review

PredictAI · Artificial Intelligence I (CPCS-331)

## Predictive maintenance and tabular classification

Predictive maintenance uses information about equipment condition to support maintenance decisions. In a supervised tabular problem, each observation has measured inputs and a labeled outcome. Carvalho et al. review machine-learning applications in predictive maintenance and show the variety of equipment, data, and learning methods used. For PredictAI, the task is to classify the recorded binary failure outcome from operating measurements and product type. A model intended to warn before an event would require a label tied to a defined future interval. [Carvalho et al., 2019](https://doi.org/10.1016/j.cie.2019.106024) · [UCI AI4I dataset, 2020](https://doi.org/10.24432/C5HS5C)

## Foundational algorithm papers

- **Random Forest.** Breiman describes an ensemble of trees built with randomized inputs to tree construction. Bootstrapped records and randomly chosen candidate features at each split are common in classification forests. Combining many trees reduces dependence on the decisions of any one tree. This approach can learn threshold rules and interactions in operating measurements. [Breiman, 2001](https://doi.org/10.1023/A:1010933404324)
- **Support Vector Machine.** Cortes and Vapnik describe support-vector networks for two-class classification. The soft-margin formulation balances a wide separation margin with penalties for margin violations. A kernel allows a nonlinear boundary on the original inputs. PredictAI proposes a radial basis function (RBF) kernel, which measures similarity using distance between scaled inputs. The foundational paper demonstrates the general approach in pattern recognition. [Cortes and Vapnik, 1995](https://doi.org/10.1007/BF00994018) · [scikit-learn SVC documentation](https://scikit-learn.org/stable/modules/generated/sklearn.svm.SVC.html)
- **XGBoost.** Chen and Guestrin describe a regularized tree-boosting system. It adds trees sequentially using gradients of a loss function and penalizes overly complex trees. In maintenance classification, later trees can refine the failure scores assigned to combinations of sensor values. [Chen and Guestrin, 2016](https://doi.org/10.1145/2939672.2939785) · [Original KDD proceedings paper](https://www.kdd.org/kdd2016/papers/files/rfp0697-chenAemb.pdf)

## Predictive maintenance studies and dataset

Matzka introduced the synthetic AI4I data in a study of explainable predictive maintenance. The paper discusses an explanatory interface and the use of model explanations in a maintenance setting. The official UCI record documents the operational variables and simulated failure mechanisms. In PredictAI, interpretations should describe what a model learned from those synthetic observations. [Matzka, 2020](https://doi.org/10.1109/AI4I49448.2020.00023) · [HTW Berlin publication record](https://www.htw-berlin.de/forschung/online-forschungskatalog/publikationen/publikation/?eid=12788) · [UCI dataset](https://doi.org/10.24432/C5HS5C)

Alnahhal et al. compare Random Forest, SVM, XGBoost, and other methods on AI4I under several imbalance-handling strategies. Their multiclass task examines rare failure types, and they report difficulty detecting some of the rarest types. This supports testing class weights and examining failure-specific metrics. PredictAI uses the supplied binary target and a row-block split, so the multiclass results do not establish which algorithm will perform best here. [Alnahhal et al., 2026](https://doi.org/10.3390/computation14040088)

Saito and Rehmsmeier explain how precision–recall analysis shows the effect of false positives when the positive class is rare. For PredictAI, failure recall measures missed events and precision reflects the proportion of alerts that are correct. Both are relevant when inspections and missed failures have different costs. [Saito and Rehmsmeier, 2015](https://doi.org/10.1371/journal.pone.0118432)

## Implications for PredictAI

The [EDA report](eda_report.md) found nonlinear-looking failure patterns in tool wear, temperature difference, and mechanical power, alongside persistent similarity between nearby rows. Random Forest and XGBoost can represent interactions through tree splits. An RBF SVM provides a comparison based on a smooth nonlinear boundary. The class imbalance and the concentration of failures in one region make evaluation design important for all three models.

AI4I's label describes machine failure at the recorded observation. Its synthetic row sequence provides no elapsed time, and the dataset supplies no explicit forecast horizon or time-to-failure target. PredictAI therefore cannot estimate the exact future time of failure. Assessing an advance warning system would require real equipment histories, time-stamped outcomes, and a defined lead time.

Bibliographic entries are available in [references.bib](references.bib).
